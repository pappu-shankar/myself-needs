"use client";

import * as React from "react";
import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ellipsis, PanelLeftClose, PanelLeftOpen, Plus, Search } from "lucide-react";
import type { SpaceModule } from "@/modules/core/auth/spaces-store";
import { cn } from "@/lib/utils";
import { activeNavHref, adminNavItem, mobileTabItems, visibleNavItems } from "@/config/nav";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { LinkPending } from "@/components/shell/link-pending";
import { useMediaQuery } from "@/lib/use-media-query";
import { SearchPalette } from "./search-palette";
import { SidebarFlyout } from "./sidebar-flyout";
import { useQuickCapture } from "./quick-capture/quick-capture-provider";
import { AccountMenu, AlertsBell } from "./sidebar-account-menu";
import type { AvatarUser } from "./sidebar-avatar";
import { SpaceSwitcher, type SwitcherSpace } from "./sidebar-space-switcher";

export interface SidebarNavProps {
  user: AvatarUser;
  isAdmin: boolean;
  spaces: SwitcherSpace[];
  /** The active space's modules, or null in the personal vault (everything shows). */
  enabledModules: SpaceModule[] | null;
  alertCount: number;
}

export function SidebarNav({ user, isAdmin, spaces, enabledModules, alertCount }: SidebarNavProps) {
  const pathname = usePathname();
  const activeHref = activeNavHref(pathname);
  const [searchOpen, setSearchOpen] = useState(false);
  // Null for a viewer, or a space with none of the modules it captures into.
  const quickCapture = useQuickCapture();
  const items = visibleNavItems(enabledModules);
  const tabs = mobileTabItems(enabledModules);
  // With Quick add the bar holds three tabs, the button between the second and third,
  // or at the end when a space has fewer than three.
  const barTabs = quickCapture ? tabs.slice(0, 3) : tabs;
  const barNodes: React.ReactNode[] = barTabs.map(({ href, label, icon: Icon }) => {
    // A child route (e.g. Gym) keeps its parent tab active.
    const active =
      activeHref !== undefined && (activeHref === href || activeHref.startsWith(`${href}/`));
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-xs focus-ring transition-colors",
          active ? "font-medium text-primary" : "text-muted-foreground",
        )}
      >
        <Icon className="size-5" aria-hidden="true" />
        <span className="max-w-full truncate">{label}</span>
      </Link>
    );
  });
  if (quickCapture) {
    barNodes.splice(
      Math.min(2, barNodes.length),
      0,
      <div key="quick-add" className="flex h-14 flex-1 items-center justify-center">
        <button
          type="button"
          onClick={() => quickCapture.open()}
          aria-label="Quick add"
          aria-haspopup="dialog"
          className="flex size-12 press items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md focus-ring"
        >
          <Plus className="size-5" aria-hidden="true" />
        </button>
      </div>,
    );
  }
  const [moreOpen, setMoreOpen] = useState(false);
  // Between phone and desktop widths the sidebar is an icon rail; on desktop the
  // user can choose the rail too.
  const narrow = useMediaQuery("(min-width: 48rem) and (max-width: 63.999rem)");
  const [collapsed, setCollapsed] = useCollapsed();
  const rail = narrow || collapsed;
  const labelClass = rail ? "sr-only" : "md:max-lg:sr-only";
  const moreActive = !tabs.some(
    (tab) => activeHref === tab.href || activeHref?.startsWith(`${tab.href}/`),
  );

  useEffect(() => {
    function handleKeydown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    }
    document.addEventListener("keydown", handleKeydown);
    return () => document.removeEventListener("keydown", handleKeydown);
  }, []);

  const linkClass = (active: boolean) =>
    cn(
      "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm focus-ring transition-colors pointer-coarse:py-3",
      rail ? "justify-center" : "md:max-lg:justify-center",
      active
        ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
        : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60",
    );

  return (
    <>
      {/* Mobile top bar: space switcher + search + alerts + account. Full sidebar below is desktop-only. */}
      <header
        data-surface="paper"
        className="flex shrink-0 items-center justify-between gap-2 border-b bg-card p-2 pt-[calc(0.5rem+env(safe-area-inset-top))] text-foreground md:hidden"
      >
        <SpaceSwitcher spaces={spaces} compact />
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search"
            className="flex size-11 items-center justify-center rounded-md text-muted-foreground focus-ring transition-colors hover:bg-muted"
          >
            <Search className="size-4" aria-hidden="true" />
          </button>
          <AlertsBell count={alertCount} />
          <AccountMenu user={user} isAdmin={isAdmin} compact />
        </div>
      </header>

      <SearchPalette
        open={searchOpen}
        onOpenChange={setSearchOpen}
        enabledModules={enabledModules}
      />

      {/* Sidebar: icon rail from 768px, full from 1024px unless collapsed. */}
      <nav
        aria-label="Main"
        data-collapsed={collapsed}
        data-surface="ink"
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-sidebar-border bg-sidebar p-2 text-sidebar-foreground md:flex",
          rail ? "w-16" : "w-16 lg:w-60 lg:p-4",
        )}
      >
        <span className={cn("px-2 pb-4 text-sm font-semibold tracking-tight", labelClass)}>
          Personal Life OS
        </span>
        <div className="mb-3">
          <SpaceSwitcher spaces={spaces} compact={rail} />
        </div>
        <div className={cn("mb-4 flex gap-1", rail ? "flex-col" : "md:max-lg:flex-col")}>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className={cn(
              "flex min-w-0 flex-1 items-center justify-between gap-2.5 rounded-md border px-2.5 py-2 text-sm text-sidebar-foreground/70 focus-ring transition-colors hover:bg-sidebar-accent/60",
              rail ? "justify-center" : "md:max-lg:justify-center",
            )}
          >
            <span className="flex items-center gap-2.5">
              <Search className="size-4" aria-hidden="true" />
              <span className={labelClass}>Search</span>
            </span>
            <kbd
              className={cn("text-xs text-muted-foreground", rail ? "hidden" : "md:max-lg:hidden")}
            >
              ⌘K
            </kbd>
          </button>
          {quickCapture && (
            <button
              type="button"
              onClick={() => quickCapture.open()}
              aria-label="Quick add"
              aria-haspopup="dialog"
              title="Quick add"
              className="flex shrink-0 items-center justify-center rounded-md border px-2.5 py-2 text-sidebar-foreground/70 focus-ring transition-colors hover:bg-sidebar-accent/60"
            >
              <Plus className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
        {/* Only the links scroll, so search above and the account below stay put. */}
        <ul className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
          {items.map((item, index) => {
            const { href, label, icon: Icon } = item;
            // The heading goes above the first visible section of its group.
            const group = GROUP_OF[href];
            const heading =
              group && group !== GROUP_OF[items[index - 1]?.href ?? ""] ? group : undefined;
            const active = activeHref === href;
            const children = "children" in item ? item.children : [];
            const sectionLink = (
              <Link
                href={href}
                // A section with a flyout names itself there, not in a native tooltip.
                title={rail && children.length === 0 ? label : undefined}
                className={linkClass(active)}
                aria-current={active ? "page" : undefined}
              >
                <Icon className="size-4" aria-hidden="true" />
                <span className={labelClass}>{label}</span>
                <LinkPending />
              </Link>
            );
            return (
              <li key={href}>
                {heading && (
                  <p
                    className={cn(
                      "px-2.5 pt-3 pb-1 text-xs font-medium text-muted-foreground",
                      rail ? "sr-only" : "md:max-lg:sr-only",
                    )}
                  >
                    {heading}
                  </p>
                )}
                {rail && children.length > 0 ? (
                  <SidebarFlyout label={label} links={children} trigger={sectionLink} />
                ) : (
                  sectionLink
                )}
                {children.length > 0 && (
                  <ul
                    // The rail has no room for sub-pages; each section's own nav lists them.
                    className={cn("mt-1 flex flex-col gap-1", rail ? "hidden" : "md:max-lg:hidden")}
                  >
                    {children.map(({ href: childHref, label: childLabel, icon: ChildIcon }) => {
                      const childActive = activeHref === childHref;
                      return (
                        <li key={childHref}>
                          <Link
                            href={childHref}
                            title={rail ? childLabel : undefined}
                            className={cn(
                              "flex items-center gap-2.5 rounded-md py-1.5 pr-2.5 pl-8 text-sm focus-ring transition-colors pointer-coarse:py-3",
                              rail
                                ? "justify-center pl-2.5"
                                : "md:max-lg:justify-center md:max-lg:pl-2.5",
                              childActive
                                ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                                : "text-sidebar-foreground/70 hover:bg-sidebar-accent/60",
                            )}
                            aria-current={childActive ? "page" : undefined}
                          >
                            <ChildIcon className="size-3.5" aria-hidden="true" />
                            <span className={labelClass}>{childLabel}</span>
                            <LinkPending />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
          {isAdmin && (
            <li>
              <Link
                href={adminNavItem.href}
                className={linkClass(activeHref === adminNavItem.href)}
                aria-current={activeHref === adminNavItem.href ? "page" : undefined}
              >
                <adminNavItem.icon className="size-4" aria-hidden="true" />
                <span className={labelClass}>{adminNavItem.label}</span>
              </Link>
            </li>
          )}
        </ul>
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          aria-pressed={collapsed}
          className="mb-2 hidden items-center justify-center rounded-md p-2 text-sidebar-foreground/60 focus-ring hover:bg-sidebar-accent/60 lg:flex"
        >
          {collapsed ? (
            <PanelLeftOpen className="size-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="size-4" aria-hidden="true" />
          )}
          <span className="sr-only">Collapse sidebar</span>
        </button>
        <div
          className={cn(
            "flex items-center gap-1 border-t border-sidebar-border pt-3",
            rail ? "flex-col" : "md:max-lg:flex-col",
          )}
        >
          <div className="min-w-0 flex-1">
            <AccountMenu user={user} isAdmin={isAdmin} compact={rail} />
          </div>
          <AlertsBell count={alertCount} />
        </div>
      </nav>

      {/* Phone bottom tabs: four sections and "More" for the rest. */}
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-header flex border-t bg-card pb-safe text-foreground md:hidden"
      >
        {barNodes}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          aria-haspopup="dialog"
          className={cn(
            "flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-xs focus-ring",
            moreActive ? "font-medium text-primary" : "text-muted-foreground",
          )}
        >
          <Ellipsis className="size-5" aria-hidden="true" />
          More
        </button>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" title="All sections">
          <ul className="flex flex-col gap-1">
            {[...items, ...(isAdmin ? [adminNavItem] : [])].map((item) => {
              const children = "children" in item ? item.children : [];
              return [item, ...children].map(({ href, label, icon: Icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={() => setMoreOpen(false)}
                    aria-current={activeHref === href ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-md py-3 pr-3 text-sm focus-ring aria-current:bg-accent aria-current:font-medium",
                      href === item.href ? "pl-3" : "pl-10",
                    )}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              ));
            })}
          </ul>
          <ThemeToggle />
        </SheetContent>
      </Sheet>
    </>
  );
}

/** Sidebar headings: the group each section sits under. */
const GROUP_OF: Record<string, string> = {
  "/finance": "Money",
  "/health": "Body & mind",
  "/mental": "Body & mind",
  "/plans": "Life",
  "/house": "Life",
  "/fashion": "Life",
  "/settings": "Life",
};

const COLLAPSED_KEY = "sidebar-collapsed";
const collapsedListeners = new Set<() => void>();

/** A per-browser preference; storage may be unavailable, which means expanded. */
function useCollapsed(): [boolean, (next: boolean) => void] {
  const collapsed = useSyncExternalStore(
    (onChange) => {
      collapsedListeners.add(onChange);
      return () => collapsedListeners.delete(onChange);
    },
    () => {
      try {
        return localStorage.getItem(COLLAPSED_KEY) === "1";
      } catch {
        return false;
      }
    },
    () => false,
  );
  return [
    collapsed,
    (next) => {
      try {
        localStorage.setItem(COLLAPSED_KEY, next ? "1" : "0");
      } catch {
        return;
      }
      collapsedListeners.forEach((listener) => listener());
    },
  ];
}
