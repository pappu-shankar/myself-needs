import { describe, expect, it } from "vitest";
import {
  activeNavHref,
  mobileTabItems,
  moduleOfPath,
  navDestinations,
  navItems,
  visibleNavItems,
} from "./nav";

describe("activeNavHref", () => {
  it("picks the most specific matching item", () => {
    expect(activeNavHref("/health")).toBe("/health");
    expect(activeNavHref("/health/gym")).toBe("/health/gym");
    expect(activeNavHref("/health/gym/library/12")).toBe("/health/gym");
    expect(activeNavHref("/finance/tax")).toBe("/finance");
  });

  it("doesn't match a mere prefix of a segment", () => {
    expect(activeNavHref("/healthy")).toBeUndefined();
  });
});

describe("visibleNavItems", () => {
  it("shows everything in the personal vault", () => {
    expect(visibleNavItems(null).map((i) => i.href)).toEqual(navItems.map((i) => i.href));
  });

  it("hides modules a space hasn't enabled, keeping Dashboard and Settings", () => {
    expect(visibleNavItems(["finance", "house"]).map((i) => i.href)).toEqual([
      "/dashboard",
      "/calendar",
      "/finance",
      "/house",
      "/settings",
    ]);
  });
});

describe("moduleOfPath", () => {
  it("maps a path to its space module", () => {
    expect(moduleOfPath("/health/gym/library")).toBe("health");
    expect(moduleOfPath("/finance")).toBe("finance");
    expect(moduleOfPath("/settings/devices")).toBeUndefined();
    expect(moduleOfPath("/dashboard")).toBeUndefined();
  });
});

describe("mobileTabItems", () => {
  it("gives at most four tabs, filled from what the space allows", () => {
    expect(mobileTabItems(null).map((i) => i.href)).toEqual([
      "/dashboard",
      "/finance",
      "/health",
      "/plans",
    ]);
    // Calendar lives under More on phones, never in the tab priority.
    expect(mobileTabItems(null).map((i) => i.href)).not.toContain("/calendar");
    expect(mobileTabItems(["house"]).map((i) => i.href)).toEqual(["/dashboard", "/house"]);
  });
});

describe("navDestinations", () => {
  it("lists child pages under their section and drops disabled modules", () => {
    expect(navDestinations(["health"]).map((d) => d.label)).toEqual([
      "Dashboard",
      "Calendar",
      "Health",
      "Health › Gym",
      "Settings",
    ]);
  });
});
