import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Meter } from "@/components/ui/meter";
import type { TodayItem, todayLists } from "./today-data";
import type { WeeklySummaryLine } from "./weekly-summary";

function TitledCard({
  title,
  note,
  href,
  link,
  children,
}: {
  title: string;
  note?: string;
  href?: string;
  link?: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
        {note && <CardDescription>{note}</CardDescription>}
        {href && (
          <CardAction>
            <Link href={href} className="text-sm text-primary hover:underline">
              {link}
            </Link>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export function NeedsYou({ items, more }: { items: TodayItem[]; more: number }) {
  return (
    <TitledCard title="Needs you">
      {items.length === 0 ? (
        <p className="text-muted-foreground">Nothing is waiting on you.</p>
      ) : (
        <ul className="divide-y">
          {items.map((item) => (
            <li key={item.key} className="flex items-center justify-between gap-3 py-3 first:pt-0">
              <div className="min-w-0">
                <p className="truncate font-medium">{item.title}</p>
                <p className="truncate text-xs text-muted-foreground">{item.detail}</p>
              </div>
              <Link href={item.href} className={buttonVariants({ variant: "outline", size: "sm" })}>
                {item.action}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {more > 0 && (
        <Link href="/finance/recurring" className="mt-3 block text-sm text-primary hover:underline">
          {more} more not logged
        </Link>
      )}
    </TitledCard>
  );
}

export function WeeklySummaryCard({ lines }: { lines: WeeklySummaryLine[] }) {
  return (
    <TitledCard title="This week" note="Last 7 days, including today">
      {lines.length === 0 ? (
        <p className="text-muted-foreground">
          Nothing to sum up for the last 7 days. Workouts and doses show here once logged, and
          spending after four weeks of history.
        </p>
      ) : (
        <ul className="divide-y">
          {lines.map((line) => (
            <li key={line.key} className="py-3 first:pt-0 last:pb-0">
              {line.text}
            </li>
          ))}
        </ul>
      )}
    </TitledCard>
  );
}

export function ComingUp({ items }: { items: ReturnType<typeof todayLists>["coming"] }) {
  return (
    <TitledCard title="Coming up" href="/calendar" link="Calendar">
      {items.length === 0 ? (
        <p className="text-muted-foreground">Nothing due in the next month.</p>
      ) : (
        <ul className="divide-y">
          {items.map((item) => (
            <li key={item.key} className="flex justify-between gap-3 py-3 first:pt-0">
              <div className="min-w-0">
                <p className="truncate font-medium">{item.title}</p>
                <p className="text-xs text-muted-foreground">{item.date}</p>
              </div>
              <span className="tabular-nums">{item.amount}</span>
            </li>
          ))}
        </ul>
      )}
    </TitledCard>
  );
}

export function GoalsCard({
  goals,
}: {
  goals: ReadonlyArray<{ id: number; name: string; progressPercent: number | null }>;
}) {
  const tracked = goals.filter((goal) => goal.progressPercent !== null).slice(0, 4);
  if (tracked.length === 0) return null;
  return (
    <TitledCard title="Goals" href="/plans" link="Plans">
      <ul className="flex flex-col gap-3">
        {tracked.map((goal) => (
          <li key={goal.id}>
            <p className="mb-1 flex justify-between gap-3">
              <span className="truncate">{goal.name}</span>
              <span className="tabular-nums">{Math.round(goal.progressPercent ?? 0)}%</span>
            </p>
            <Meter percent={goal.progressPercent ?? 0} />
          </li>
        ))}
      </ul>
    </TitledCard>
  );
}
