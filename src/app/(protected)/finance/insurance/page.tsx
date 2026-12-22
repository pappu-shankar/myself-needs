import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { addDays, todayIso } from "@/lib/dates";
import { getRecurringRules, getInsurancePolicies } from "@/modules/finance";
import type { SearchParams } from "@/lib/list-params";
import { listHref, parseListParams } from "@/lib/list-params";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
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
import { ListToolbar } from "@/components/patterns/list-toolbar";
import { NoMatches, NoRecords } from "@/components/patterns/list-empty";
import { FactsCard } from "@/components/ui/side-cards";
import { fmt } from "../_components/overview-format";
import { AddInsurance, InsuranceActions } from "./insurance-row-actions";
import { filterPolicies, SPEC } from "./list";

export const metadata: Metadata = {
  title: "Insurance — Personal Life OS",
};

const PATH = "/finance/insurance";

export default async function InsurancePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireUser();
  const state = parseListParams(await searchParams, SPEC);
  const recurringRules = getRecurringRules();
  const all = getInsurancePolicies({ includeArchived: true });
  const shown = filterPolicies(all, state);
  const today = todayIso();
  const horizon = addDays(today, 60);
  const renewing = all
    .filter(
      (p) => !p.archivedAt && p.renewalDate && p.renewalDate >= today && p.renewalDate <= horizon,
    )
    .sort((a, b) => (a.renewalDate ?? "").localeCompare(b.renewalDate ?? ""));

  return (
    <DetailPage
      aside={
        <FactsCard
          title="Next 60 days"
          rows={
            renewing.length > 0
              ? renewing.map((p) => ({
                  label: `${p.provider} — ${p.name}`,
                  value: fmt(p.premiumAmountMinor, p.currency),
                  hint: p.renewalDate ?? undefined,
                }))
              : [{ label: "Nothing renews", value: "—" }]
          }
          href="/calendar"
          link="Calendar"
        />
      }
      title="Insurance"
      // The empty state offers the same button, so show it once.
      actions={all.length > 0 ? <AddInsurance recurringRules={recurringRules} /> : undefined}
    >
      {all.length === 0 ? (
        <NoRecords
          title="No insurance policies yet"
          description="Add one to get started — life, health, term, or vehicle."
          action={<AddInsurance recurringRules={recurringRules} />}
        />
      ) : (
        <>
          <ListToolbar
            path={PATH}
            spec={SPEC}
            state={state}
            statusLabels={{ active: "Active", archived: "Archived", all: "All" }}
            sortLabels={{ renewal: "Renewal date", name: "Name", type: "Type" }}
            searchLabel="Search policies"
          />
          {shown.length === 0 ? (
            <NoMatches
              clearHref={listHref(PATH, state, SPEC, { query: "", status: SPEC.statuses[0] })}
            />
          ) : (
            <Card className="py-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Policy</TableHead>
                    <TableHead className="hidden md:table-cell">Type</TableHead>
                    <TableHead className="text-right">Premium</TableHead>
                    <TableHead className="hidden md:table-cell">Frequency</TableHead>
                    <TableHead className="hidden md:table-cell">Renewal date</TableHead>
                    <TableHead className="hidden md:table-cell">Tax</TableHead>
                    <TableHead className="w-14">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shown.map((p) => {
                    const renewalPassed = p.renewalDate != null && p.renewalDate < today;
                    const frequency = p.premiumFrequency.replace("_", "-");
                    const tax =
                      [p.is80cEligible ? "80C" : null, p.is80dEligible ? "80D" : null]
                        .filter(Boolean)
                        .join(", ") || "—";
                    const renewal = `${p.renewalDate ?? "—"}${renewalPassed ? " (passed)" : ""}`;
                    return (
                      <TableRow key={p.id}>
                        <TableCell>
                          <span className="font-medium">
                            {p.provider} — {p.name}
                          </span>
                          {p.archivedAt && (
                            <Badge variant="outline" className="ml-2">
                              Archived
                            </Badge>
                          )}
                          {/* On a phone type, frequency, renewal and tax fold under the name. */}
                          <span className="block text-xs text-muted-foreground md:hidden">
                            <span className="capitalize">{p.type}</span> ·{" "}
                            <span className="capitalize">{frequency}</span> ·{" "}
                            <span
                              className={cn("tabular-nums", renewalPassed && "text-destructive")}
                            >
                              Renews {renewal}
                            </span>
                            {tax !== "—" && ` · ${tax}`}
                          </span>
                        </TableCell>
                        <TableCell className="hidden text-muted-foreground capitalize md:table-cell">
                          {p.type}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatMoney({ minor: p.premiumAmountMinor, currency: p.currency })}
                        </TableCell>
                        <TableCell className="hidden text-muted-foreground capitalize md:table-cell">
                          {frequency}
                        </TableCell>
                        <TableCell
                          className={cn(
                            "hidden tabular-nums md:table-cell",
                            renewalPassed && "text-destructive",
                          )}
                        >
                          {renewal}
                        </TableCell>
                        <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                          {tax}
                        </TableCell>
                        <TableCell className="text-right">
                          <InsuranceActions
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
      )}
    </DetailPage>
  );
}
