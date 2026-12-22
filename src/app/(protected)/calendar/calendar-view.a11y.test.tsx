import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { axe } from "vitest-axe";
import { expectNoAxeViolations } from "@/test/a11y";
import type { TimelineItem } from "@/types/timeline";
import { CalendarView } from "./calendar-view";
import { buildMonthGrid } from "./month";

const base = { module: "finance", kind: "renewal", href: "/finance/insurance" } as const;
const items: TimelineItem[] = [
  { ...base, id: "1", date: "2026-12-07", title: "Health renewal", status: "due" },
  { ...base, id: "2", date: "2026-12-07", title: "Car renewal", status: "upcoming" },
  { ...base, id: "3", date: "2026-12-07", title: "Term renewal", status: "done" },
  { ...base, id: "4", date: "2026-12-07", title: "Home renewal", status: "upcoming" },
  { ...base, id: "5", date: "2026-12-20", title: "Goal", module: "plans", status: "upcoming" },
];

describe("CalendarView", () => {
  it("has no accessibility violations", async () => {
    const { container } = render(
      <main>
        <h1>December 2026</h1>
        <CalendarView
          grid={buildMonthGrid("2026-12")}
          items={items}
          today="2026-12-07"
          selectedDay={null}
        />
      </main>,
    );
    expectNoAxeViolations(await axe(container));
  });

  it("caps a day at three items, offers +N more and marks today", () => {
    render(
      <CalendarView
        grid={buildMonthGrid("2026-12")}
        items={items}
        today="2026-12-07"
        selectedDay="2026-12-07"
      />,
    );
    const cell = screen.getByRole("cell", { name: /Monday, December 7, 4 items/ });
    expect(cell).toHaveAttribute("aria-current", "date");
    expect(within(cell).getAllByRole("link", { name: /renewal/ })).toHaveLength(3);
    expect(within(cell).getByRole("link", { name: "+1 more" })).toHaveAttribute(
      "href",
      "/calendar?month=2026-12&day=2026-12-07#agenda",
    );
  });

  it("labels status in words in the agenda", () => {
    render(
      <CalendarView
        grid={buildMonthGrid("2026-12")}
        items={items}
        today="2026-12-07"
        selectedDay={null}
      />,
    );
    const day = screen.getByRole("listitem", { name: "Monday, December 7" });
    expect(within(day).getAllByText(/^(Due|Upcoming|Done)$/)).toHaveLength(4);
  });

  it("says so when the month is empty", () => {
    render(
      <CalendarView
        grid={buildMonthGrid("2026-11")}
        items={[]}
        today="2026-12-07"
        selectedDay={null}
      />,
    );
    expect(screen.getByText("Nothing is scheduled this month.")).toBeInTheDocument();
  });
});
