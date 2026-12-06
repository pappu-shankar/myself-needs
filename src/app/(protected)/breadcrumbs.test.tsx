import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { Breadcrumbs, GROUP_HOMES } from "./breadcrumbs";

let pathname = "/finance/wealth/platforms";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

describe("Breadcrumbs", () => {
  it("never links a crumb to a route that has no page", () => {
    pathname = "/finance/wealth/platforms";
    render(<Breadcrumbs />);
    // /finance/wealth is a group, not a page; its crumb opens the wealth home.
    expect(screen.getByRole("link", { name: "Wealth" })).toHaveAttribute(
      "href",
      "/finance/investments",
    );
    expect(screen.getByRole("link", { name: "Finance" })).toHaveAttribute("href", "/finance");
  });
});

describe("breadcrumb parents", () => {
  it("every folder above a page is itself a page, or is mapped to a group home that is", () => {
    const root = path.join(process.cwd(), "src/app/(protected)");
    const missing: string[] = [];
    const walk = (dir: string, route: string) => {
      for (const name of readdirSync(dir)) {
        const full = path.join(dir, name);
        if (!statSync(full).isDirectory()) continue;
        const next = `${route}/${name}`;
        const hasPageBelow = readdirSync(full, { recursive: true }).some((f) =>
          String(f).endsWith("page.tsx"),
        );
        if (!name.startsWith("[") && !name.startsWith("_") && hasPageBelow) {
          const isPage = existsSync(path.join(full, "page.tsx"));
          const home = GROUP_HOMES[next];
          if (!isPage && !(home && existsSync(path.join(root, home, "page.tsx"))))
            missing.push(next);
        }
        walk(full, next);
      }
    };
    walk(root, "");
    expect(missing).toEqual([]);
  });
});
