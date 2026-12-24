import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

const addGoal = vi.fn();
vi.mock("@/modules/plans/actions/goals", () => ({
  addGoalAction: (state: unknown, data: FormData) => addGoal(state, data),
}));

import { GoalForm } from "./goal-form";

const select = (label: string) => screen.getByLabelText(label) as HTMLSelectElement;

describe("goal form currency", () => {
  it("starts at the base currency and keeps the choice after a refused save", async () => {
    addGoal.mockResolvedValue({ error: "No", values: { name: "Trip", currency: "USD" } });
    render(<GoalForm baseCurrency="GBP" currencies={["INR", "USD", "GBP"]} />);
    fireEvent.change(select("Type"), { target: { value: "financial" } });
    expect(select("Currency").value).toBe("GBP");

    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: "Trip" } });
    fireEvent.change(select("Currency"), { target: { value: "USD" } });
    fireEvent.click(screen.getByRole("button", { name: "Add goal" }));

    await waitFor(() => expect(screen.getByRole("alert").textContent).toContain("No"));
    expect((addGoal.mock.calls[0][1] as FormData).get("currency")).toBe("USD");
    expect(select("Currency").value).toBe("USD");
    expect(select("Type").value).toBe("financial");
  });
});
