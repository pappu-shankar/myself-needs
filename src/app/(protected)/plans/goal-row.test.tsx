import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NoticesProvider } from "@/components/shell/notices";
import type { Goal } from "@/modules/plans/contracts";

const setProgress = vi.fn();
vi.mock("@/modules/plans/actions/goals", () => ({
  setGoalProgressInstantAction: (input: unknown) => setProgress(input),
}));

import { GoalRow } from "./goal-row";

const goal = {
  id: 3,
  name: "Read more",
  type: "other",
  priority: "important",
  targetDate: null,
  targetAmountMinor: null,
  currency: "INR",
  progressPercent: 20,
  note: null,
} as unknown as Goal;

function setup() {
  return render(
    <NoticesProvider>
      <table>
        <tbody>
          <GoalRow goal={goal} linkedHoldings={[]} />
        </tbody>
      </table>
    </NoticesProvider>,
  );
}

function save(value: string) {
  fireEvent.change(screen.getByLabelText("Progress percent for Read more"), {
    target: { value },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
}

describe("goal progress", () => {
  beforeEach(() => setProgress.mockReset());

  it("updates at once and ignores a second save while pending", async () => {
    let finish!: (v: { ok: boolean }) => void;
    setProgress.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    setup();

    save("60");
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("60 percent"));
    fireEvent.submit(screen.getByRole("button", { name: "Save" }).closest("form")!);
    expect(setProgress).toHaveBeenCalledTimes(1);
    expect(setProgress).toHaveBeenCalledWith({ id: 3, progressPercent: 60 });
    finish({ ok: true });
  });

  it("goes back to the saved value with a message when refused", async () => {
    setProgress.mockResolvedValue({ error: "Too high" });
    setup();

    save("60");
    expect((await screen.findByRole("alert")).textContent).toContain("Too high");
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("20 percent"));
  });
});

describe("financial goal", () => {
  it("shows its target in its own currency before anything is linked", () => {
    render(
      <NoticesProvider>
        <table>
          <tbody>
            <GoalRow
              goal={{ ...goal, type: "financial", currency: "USD", targetAmountMinor: 150050 }}
              linkedHoldings={[]}
            />
          </tbody>
        </table>
      </NoticesProvider>,
    );

    expect(screen.getByText("Target $1,500.50 · No linked holdings")).toBeTruthy();
  });
});
