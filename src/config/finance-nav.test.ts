import { describe, expect, it } from "vitest";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import {
  FINANCE_BUILT_PAGES,
  FINANCE_PAGES,
  FINANCE_SECTIONS,
  FINANCE_SEGMENT_LABELS,
  pageOfPath,
  sectionOfPath,
} from "./finance-nav";

function routeFileExists(appDir: string, href: string): boolean {
  const dir = path.join(appDir, href.replace(/^\//, ""));
  if (existsSync(path.join(dir, "page.tsx"))) return true;
  const parentDir = path.dirname(dir);
  if (!existsSync(parentDir)) return false;
  const siblings = readdirSync(parentDir);
  const dynamicDir = siblings.find((s) => s.startsWith("[") && s.endsWith("]"));
  return !!dynamicDir && existsSync(path.join(parentDir, dynamicDir, "page.tsx"));
}

describe("finance IA config", () => {
  it("lists every section in order", () => {
    expect(FINANCE_SECTIONS.map((s) => s.id)).toEqual(["wealth", "cash-flow", "plan", "settings"]);
  });

  it("points every built page at a route that exists", () => {
    const appDir = path.join(process.cwd(), "src", "app", "(protected)");
    for (const page of FINANCE_BUILT_PAGES) {
      expect(
        routeFileExists(appDir, page.href),
        `${page.href} is in the IA config but has no page.tsx`,
      ).toBe(true);
    }
  });

  it("marks a page planned only when its route does not exist yet", () => {
    const appDir = path.join(process.cwd(), "src", "app", "(protected)");
    for (const page of FINANCE_PAGES.filter((p) => p.planned)) {
      expect(
        routeFileExists(appDir, page.href),
        `${page.href} is marked planned but the route exists — drop the flag`,
      ).toBe(false);
    }
  });

  it("gives every page a distinct route and a distinct breadcrumb segment", () => {
    const hrefs = FINANCE_PAGES.map((p) => p.href);
    expect(new Set(hrefs).size, "two pages share a route").toBe(hrefs.length);
    const segments = hrefs.map((h) => h.split("/").pop());
    expect(new Set(segments).size, "two pages share a last segment").toBe(segments.length);
  });

  it("derives a breadcrumb label for every page, matching its nav title", () => {
    for (const page of FINANCE_PAGES) {
      expect(FINANCE_SEGMENT_LABELS[page.href.split("/").pop()!]).toBe(page.title);
    }
  });

  it("resolves a nested route to its own page, not to a shorter prefix", () => {
    expect(pageOfPath("/finance/investments/holdings")?.href).toBe("/finance/investments");
    expect(sectionOfPath("/finance/investments/holdings")?.id).toBe("wealth");
    expect(sectionOfPath("/finance/tax/capital-gains")?.id).toBe("plan");
    expect(sectionOfPath("/finance/accounts")?.id).toBe("wealth");
    expect(sectionOfPath("/finance/debts")?.id).toBe("cash-flow");
    expect(sectionOfPath("/finance/budgets")?.id).toBe("plan");
    expect(sectionOfPath("/finance/settings")?.id).toBe("settings");
    expect(sectionOfPath("/finance/wealth/stocks-etfs")?.id).toBe("wealth");
    expect(sectionOfPath("/finance/wealth/platforms")?.id).toBe("wealth");
  });

  it("resolves nothing for the hub itself or an unknown route", () => {
    expect(sectionOfPath("/finance")).toBeUndefined();
    expect(sectionOfPath("/finance/not-a-page")).toBeUndefined();
    expect(sectionOfPath("/finance/accountsomething")).toBeUndefined();
  });

  it("gives every section at least one page", () => {
    for (const section of FINANCE_SECTIONS) {
      expect(section.pages.length, `${section.id} has no pages`).toBeGreaterThan(0);
    }
  });
});
