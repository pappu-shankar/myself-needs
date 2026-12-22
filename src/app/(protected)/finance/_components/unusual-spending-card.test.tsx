import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { axe } from "vitest-axe";
import { expectNoAxeViolations } from "@/test/a11y";
import type { UnusualSpendingFlag } from "@/modules/finance";
import { UnusualSpendingCard } from "./unusual-spending-card";

const flag = (categoryId: number, why: string): UnusualSpendingFlag => ({
  kind: "month",
  categoryId,
  categoryName: `Category ${categoryId}`,
  currency: "INR",
  amountMinor: 1_240_000,
  usualMinor: 600_000,
  transactionId: null,
  why,
});

describe("UnusualSpendingCard", () => {
  it("renders nothing without flags", () => {
    const { container } = render(<UnusualSpendingCard flags={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows at most three, in order, accessibly", async () => {
    const flags = [1, 2, 3, 4].map((id) => flag(id, `Reason ${id}`));
    const { container } = render(<UnusualSpendingCard flags={flags} />);
    expect(screen.getByRole("heading", { name: "Unusual spending" })).toBeInTheDocument();
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "Reason 1",
      "Reason 2",
      "Reason 3",
    ]);
    expectNoAxeViolations(await axe(container));
  });
});
