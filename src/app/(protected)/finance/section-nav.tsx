"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { FINANCE_HOME, FINANCE_SECTIONS, pageOfPath, sectionOfPath } from "@/config/finance-nav";

/**
 * The finance section navigation — MONEY / WEALTH / DEBT / GOALS / TAX /
 * INTELLIGENCE — plus the pages of whichever section is open.
 *
 * Two rows rather than a flat list of every page: the module has ~14 pages, and
 * a flat list of fourteen is a list nobody reads. Entirely derived from
 * `ia-config.ts`, so a new page appears here, in the breadcrumb trail and on
 * the hub from one edit.
 */
export function FinanceSectionNav() {
  const pathname = usePathname();
  const activeSection = sectionOfPath(pathname);
  const activePage = pageOfPath(pathname);
  const nav = useRef<HTMLElement>(null);

  // Each row scrolls sideways on a phone; bring the open section and page into view.
  useEffect(() => {
    for (const current of nav.current?.querySelectorAll(
      '[aria-current="true"], [aria-current="page"]',
    ) ?? []) {
      current.scrollIntoView({ inline: "center", block: "nearest" });
    }
  }, [pathname]);

  return (
    <nav
      ref={nav}
      aria-label="Finance sections"
      className="relative -mx-4 mb-6 flex flex-col gap-2 px-4 md:mx-0 md:px-0"
    >
      <ul className="flex flex-nowrap items-center gap-1 overflow-x-auto md:flex-wrap md:overflow-visible">
        <li className="shrink-0">
          <Link
            href={FINANCE_HOME}
            aria-current={pathname === FINANCE_HOME ? "page" : undefined}
            className={cn(
              "inline-flex h-8 items-center rounded-md px-3 text-sm transition-colors pointer-coarse:h-11",
              pathname === FINANCE_HOME
                ? "bg-secondary font-medium text-secondary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            Overview
          </Link>
        </li>
        {FINANCE_SECTIONS.map((section) => {
          const isActive = activeSection?.id === section.id;
          // A section links to its first built page: a section is a grouping,
          // not a route, so there is nothing at `/finance/money` to land on.
          const target = section.pages.find((p) => !p.planned);
          const Icon = section.icon;
          return (
            <li key={section.id} className="shrink-0">
              {target ? (
                <Link
                  href={target.href}
                  aria-current={isActive ? "true" : undefined}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm transition-colors pointer-coarse:h-11",
                    isActive
                      ? "bg-secondary font-medium text-secondary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Icon aria-hidden className="size-3.5" />
                  {section.label}
                </Link>
              ) : (
                <span className="inline-flex h-8 cursor-default items-center gap-1.5 px-3 text-sm text-muted-foreground/60">
                  <Icon aria-hidden className="size-3.5" />
                  {section.label}
                  <span className="sr-only"> (not built yet)</span>
                </span>
              )}
            </li>
          );
        })}
      </ul>

      {activeSection && activeSection.pages.length > 1 && (
        <ul className="flex flex-nowrap items-center gap-x-4 gap-y-1 overflow-x-auto pl-1 whitespace-nowrap md:flex-wrap md:overflow-visible">
          {activeSection.pages.map((page) =>
            page.planned ? (
              <li key={page.href} className="shrink-0 text-xs text-muted-foreground/60">
                {page.title}
                <span className="sr-only"> (not built yet)</span>
              </li>
            ) : (
              <li key={page.href} className="shrink-0">
                <Link
                  href={page.href}
                  aria-current={activePage?.href === page.href ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-6 items-center text-xs underline-offset-4 transition-colors hover:underline pointer-coarse:min-h-11",
                    activePage?.href === page.href
                      ? "font-medium text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {page.title}
                </Link>
              </li>
            ),
          )}
        </ul>
      )}
    </nav>
  );
}
