import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import Link from "next/link";
import { getInsights, type Insight, type InsightCategory } from "@/modules/finance";
import { ListPage } from "@/components/patterns/page-templates";
import { NoRecords } from "@/components/patterns/list-empty";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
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

  const byCategory: Record<InsightCategory, Insight[]> = {
    audit: [],
    advocate: [],
    compliance: [],
  };
  for (const insight of insights) byCategory[insight.category].push(insight);

  return (
    <ListPage
      title="Insights"
      description="Auditor, advocate, and compliance-watch rules — reading the same numbers as the rest of Finance, never a second opinion."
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
    </ListPage>
  );
}
