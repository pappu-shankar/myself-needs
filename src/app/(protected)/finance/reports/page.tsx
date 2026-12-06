import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import Link from "next/link";
import {
  getIncomeExpenseReport,
  getEmergencyFundMonths,
  getCurrentAllocation,
} from "@/modules/finance";
import { buttonVariants } from "@/components/ui/button";
import { StatTile } from "@/components/ui/stat-tile";
import { DashboardPage } from "@/components/patterns/page-templates";
import { formatPercent } from "@/lib/format";
import { IncomeExpenseChart } from "./income-expense-chart";
import { CategoryBreakdownChart } from "./category-breakdown-chart";
import { AllocationBreakdownChart } from "./allocation-breakdown-chart";

export const metadata: Metadata = {
  title: "Reports — Personal Life OS",
};

function formatMonths(months: number | null) {
  return months === null ? "—" : `${months.toFixed(1)} months`;
}

export default async function ReportsPage() {
  await requireUser();
  const { trend, categoryBreakdown, savingsRate, baseCurrency } = getIncomeExpenseReport();
  const { months: emergencyFundMonths } = getEmergencyFundMonths();
  const allocation = getCurrentAllocation();

  return (
    <DashboardPage
      title="Reports"
      description="Income, expenses, allocation, and emergency fund coverage."
      actions={
        <>
          <Link href="/finance/settings" className={buttonVariants({ variant: "outline" })}>
            Allocation targets
          </Link>
          <Link href="/finance" className={buttonVariants({ variant: "outline" })}>
            Back to Finance
          </Link>
        </>
      }
      stats={
        <>
          <StatTile label="Savings rate" value={formatPercent(savingsRate, 1)} />
          <StatTile label="Emergency fund" value={formatMonths(emergencyFundMonths)} />
        </>
      }
    >
      <div className="lg:col-span-2">
        <IncomeExpenseChart trend={trend} baseCurrency={baseCurrency} />
      </div>
      <div className="lg:col-span-2">
        <CategoryBreakdownChart categories={categoryBreakdown} baseCurrency={baseCurrency} />
      </div>
      <div className="lg:col-span-2">
        <AllocationBreakdownChart allocation={allocation} />
      </div>
    </DashboardPage>
  );
}
