import * as React from "react";
import { PageHeader } from "@/components/ui/page-header";
import { cn } from "@/lib/utils";

/*
 * The page shapes. A page picks one and fills its slots; spacing and the
 * desktop/phone behaviour are decided here and nowhere else.
 */

type HeaderProps = React.ComponentProps<typeof PageHeader>;

/** Title and primary action, an optional summary, then one list. */
export function ListPage({
  summary,
  children,
  ...header
}: HeaderProps & { summary?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader {...header} />
      {summary}
      {children}
    </div>
  );
}

/** Two thirds main, one third context. Stacks on phones, main first. */
export function DetailPage({
  aside,
  children,
  ...header
}: HeaderProps & { aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader {...header} />
      <div className={cn("grid grid-cols-1 items-start gap-6", aside && "lg:grid-cols-3")}>
        <div className={cn("flex min-w-0 flex-col gap-6", aside && "lg:col-span-2")}>
          {children}
        </div>
        {aside && <aside className="flex min-w-0 flex-col gap-6">{aside}</aside>}
      </div>
    </div>
  );
}

/** A long form: same two-column shape, with a SaveBar as its last child. */
export const FormPage = DetailPage;

/** One narrow column of cards. */
export function SettingsPage({ children, ...header }: HeaderProps & { children: React.ReactNode }) {
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <PageHeader {...header} />
      {children}
    </div>
  );
}

/** Headline figures first, then the panels that explain them. */
export function DashboardPage({
  stats,
  children,
  ...header
}: HeaderProps & { stats?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader {...header} />
      {stats && <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{stats}</div>}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">{children}</div>
    </div>
  );
}
