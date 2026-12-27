import * as React from "react";
import { PageHeader } from "@/components/ui/page-header";
import { StatStrip } from "@/components/ui/stat-tile";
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
      <PageHeader {...header} className="pb-0" />
      {summary}
      {children}
    </div>
  );
}

/**
 * Two thirds main, one third context. Stacks on phones, main first. For a page
 * whose header lives in a layout; other pages use `DetailPage`.
 */
export function Columns({
  aside,
  children,
}: {
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("grid grid-cols-1 items-start gap-6", aside && "lg:grid-cols-3")}>
      <div className={cn("flex min-w-0 flex-col gap-6", aside && "lg:col-span-2")}>{children}</div>
      {aside && <aside className="flex min-w-0 flex-col gap-6">{aside}</aside>}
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
      <PageHeader {...header} className="pb-0" />
      <Columns aside={aside}>{children}</Columns>
    </div>
  );
}

/**
 * A long form. Deliberately the same shape as `DetailPage` (the form in the main
 * column, help in `aside`), with a `SaveBar` as its last child when the form runs
 * past a screen. Kept as its own name because the page recipe in
 * docs/design/components.md picks templates by what the page is for.
 */
export const FormPage = DetailPage;

/** One narrow column of cards, or full width when its content brings `Columns`. */
export function SettingsPage({
  children,
  wide = false,
  ...header
}: HeaderProps & { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={cn("flex flex-col gap-6", !wide && "max-w-2xl")}>
      <PageHeader {...header} className="pb-0" />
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
      <PageHeader {...header} className="pb-0" />
      {stats && <StatStrip>{stats}</StatStrip>}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">{children}</div>
    </div>
  );
}
