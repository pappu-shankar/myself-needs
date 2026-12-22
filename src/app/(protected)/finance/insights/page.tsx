import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import Link from "next/link";
import {
  getEmergencyFundMonths,
  getIncomeExpenseReport,
  getInsights,
  type Insight,
  type InsightCategory,
} from "@/modules/finance";
import { DetailPage } from "@/components/patterns/page-templates";
import { NoRecords } from "@/components/patterns/list-empty";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { FactsCard } from "@/components/ui/side-cards";
import { fmt } from "../_components/overview-format";
import { InsightRow } from "./insight-row";

export const metadata: Metadata = {
  title: "Insights — Personal Life OS",
};

const CATEGORY_META: Record<InsightCategory, { title: string; description: string }> = {
  audit: { title: "Auditor", description: "Data-quality issues worth a second look." },
  advocate: {
    title: "Advocate",
    description: "Suggestions that could put money back in your pocket.",
  },
  compliance: {
    title: "Compliance watch",
    description: "Limits, thresholds, and dates that need attention.",
  },
};

function CategorySection({
  category,
  insights,
}: {
  category: InsightCategory;
  insights: Insight[];
}) {
  const meta = CATEGORY_META[category];
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-medium">{meta.title}</CardTitle>
        <p className="mt-1 text-sm text-muted-foreground">{meta.description}</p>
      </CardHeader>
      <CardContent>
        {insights.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing here right now.</p>
        ) : (
          <ul>
            {insights.map((insight) => (
              <InsightRow key={insight.id} insight={insight} />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export default async function InsightsPage() {
  await requireUser();
  const insights = getInsights();
  const spend = getIncomeExpenseReport({ months: 6 });
  const cash = getEmergencyFundMonths().liquidAssets;
  const basedOn = [
    ...(spend.trend.length > 0 && spend.totalExpense.complete
      ? [
          {
            label: "Average monthly spend",
            value: fmt(spend.totalExpense.baseMinor / spend.trend.length, spend.baseCurrency),
            hint: `over ${spend.trend.length} ${spend.trend.length === 1 ? "month" : "months"}`,
          },
        ]
      : []),
    ...(cash.complete
      ? [{ label: "Cash on hand", value: fmt(cash.baseMinor, cash.baseCurrency) }]
      : []),
  ];

  const byCategory: Record<InsightCategory, Insight[]> = {
    audit: [],
    advocate: [],
    compliance: [],
  };
  for (const insight of insights) byCategory[insight.category].push(insight);

  return (
    <DetailPage
      title="Insights"
      aside={
        basedOn.length > 0 ? (
          <FactsCard title="Based on" rows={basedOn} href="/finance/settings" link="Settings" />
        ) : undefined
      }
      actions={
        <>
          <Link href="/finance/settings" className={buttonVariants({ variant: "outline" })}>
            Thresholds
          </Link>
          <Link href="/finance" className={buttonVariants({ variant: "outline" })}>
            Back to Finance
          </Link>
        </>
      }
    >
      {insights.length === 0 ? (
        <NoRecords
          title="Nothing to flag right now"
          description="Insights will show up here as your data grows."
        />
      ) : (
        <>
          <CategorySection category="audit" insights={byCategory.audit} />
          <CategorySection category="advocate" insights={byCategory.advocate} />
          <CategorySection category="compliance" insights={byCategory.compliance} />
        </>
      )}
    </DetailPage>
  );
}
