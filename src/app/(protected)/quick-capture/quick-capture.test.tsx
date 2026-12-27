import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { axe } from "vitest-axe";
import { expectNoAxeViolations } from "@/test/a11y";
import { NoticesProvider } from "@/components/shell/notices";
import { QuickCaptureProvider, useQuickCapture } from "./quick-capture-provider";
import type { SpaceModule } from "@/modules/core/auth/spaces-store";
import type { QuickCaptureOptions } from "./types";

const options: QuickCaptureOptions = {
  accounts: [{ id: 1, name: "HDFC", currency: "INR" }],
  categories: [
    { id: 7, name: "Groceries", type: "expense" },
    { id: 8, name: "Salary", type: "income" },
  ],
  goals: [{ id: 3, name: "Run 5k", progressPercent: 20 }],
  metricTypes: [
    { value: "weight", label: "Weight", unit: "kg" },
    { value: "custom", label: "Other", unit: "" },
  ],
};

const optionsAction = vi.fn();
const addTransaction = vi.fn();
const addMetric = vi.fn();
const checkin = vi.fn();
const goalProgress = vi.fn();

vi.mock("./options-action", () => ({
  quickCaptureOptionsAction: (...args: unknown[]) => optionsAction(...args),
}));
vi.mock("@/modules/finance/actions/domain/transactions", () => ({
  addTransactionAction: (...args: unknown[]) => addTransaction(...args),
}));
vi.mock("@/modules/health/actions/metrics", () => ({
  addMetricAction: (...args: unknown[]) => addMetric(...args),
}));
vi.mock("@/modules/health/actions/gym/readiness", () => ({
  upsertReadinessCheckinAction: (...args: unknown[]) => checkin(...args),
}));
vi.mock("@/modules/plans/actions/goals", () => ({
  updateGoalProgressAction: (...args: unknown[]) => goalProgress(...args),
}));

function Opener({ tab }: { tab?: "expense" | "metric" | "checkin" | "goal" }) {
  const quick = useQuickCapture();
  if (!quick) return <p>no quick add</p>;
  return (
    <button type="button" onClick={() => quick.open(tab)}>
      Quick add
    </button>
  );
}

function setup(
  props: { canWrite?: boolean; modules?: readonly SpaceModule[] | null; tab?: "goal" } = {},
) {
  return render(
    <NoticesProvider>
      <QuickCaptureProvider
        canWrite={props.canWrite ?? true}
        enabledModules={props.modules ?? null}
      >
        <Opener tab={props.tab} />
      </QuickCaptureProvider>
    </NoticesProvider>,
  );
}

async function openPanel() {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Quick add" }));
  });
  return screen.findByRole("dialog", { name: "Quick add" });
}

beforeEach(() => {
  vi.clearAllMocks();
  optionsAction.mockResolvedValue(options);
  for (const action of [addTransaction, addMetric, checkin, goalProgress]) {
    action.mockResolvedValue({ ok: true });
  }
});

describe("quick capture panel", () => {
  it("offers all four tabs, and loads the pickers only when opened", async () => {
    setup();
    expect(optionsAction).not.toHaveBeenCalled();
    await openPanel();
    expect(optionsAction).toHaveBeenCalledWith(["expense", "metric", "checkin", "goal"]);
    for (const name of ["Money", "Weight", "Check-in", "Goal"]) {
      expect(screen.getByRole("tab", { name })).toBeTruthy();
    }
    expect(await screen.findByRole("button", { name: "Log expense" })).toBeTruthy();
  });

  it("shows only the tabs of the space's enabled modules", async () => {
    setup({ modules: ["health"] });
    await openPanel();
    expect(screen.queryByRole("tab", { name: "Money" })).toBeNull();
    expect(screen.queryByRole("tab", { name: "Goal" })).toBeNull();
    expect(screen.getByRole("tab", { name: "Weight" })).toBeTruthy();
    expect(screen.getByRole("tab", { name: "Check-in" })).toBeTruthy();
    expect(optionsAction).toHaveBeenCalledWith(["metric", "checkin"]);
  });

  it("is absent for viewers and for spaces without the modules", () => {
    setup({ canWrite: false });
    expect(screen.getByText("no quick add")).toBeTruthy();
  });

  it("is absent when no enabled module can capture", () => {
    setup({ modules: ["house"] });
    expect(screen.getByText("no quick add")).toBeTruthy();
  });

  it("logs an expense, closes, and confirms with the amount and category", async () => {
    setup();
    await openPanel();
    fireEvent.change(await screen.findByLabelText(/^Amount/), { target: { value: "450" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Log expense" }));
    });
    await waitFor(() => expect(addTransaction).toHaveBeenCalled());
    const data = addTransaction.mock.calls[0][1] as FormData;
    expect(Object.fromEntries(data)).toMatchObject({
      type: "expense",
      amount: "450",
      accountId: "1",
      categoryId: "7",
    });
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Quick add" })).toBeNull());
    expect(screen.getByRole("status").textContent).toContain("Logged ₹450.00 to Groceries");
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });

  it.each([
    { type: "income", expected: { categoryId: "8" }, button: "Log income" },
    { type: "transfer", expected: { toAccountId: "2" }, button: "Log transfer" },
  ])("logs $type on any date", async ({ type, expected, button }) => {
    optionsAction.mockResolvedValue({
      ...options,
      accounts: [...options.accounts, { id: 2, name: "Cash", currency: "INR" }],
    });
    setup();
    await openPanel();
    fireEvent.change(await screen.findByLabelText("Type"), { target: { value: type } });
    fireEvent.change(screen.getByLabelText(/^Amount/), { target: { value: "90" } });
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2026-01-05" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: button }));
    });
    await waitFor(() => expect(addTransaction).toHaveBeenCalled());
    expect(Object.fromEntries(addTransaction.mock.calls[0][1] as FormData)).toMatchObject({
      type,
      date: "2026-01-05",
      accountId: "1",
      ...expected,
    });
  });

  it("shows the action's validation error and stays open", async () => {
    addTransaction.mockResolvedValue({
      error: "Must be more than zero",
      fieldErrors: { amount: ["Must be more than zero"] },
    });
    setup();
    await openPanel();
    fireEvent.change(await screen.findByLabelText(/^Amount/), { target: { value: "0" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Log expense" }));
    });
    expect((await screen.findAllByText("Must be more than zero")).length).toBeGreaterThan(0);
    expect(screen.getByRole("dialog", { name: "Quick add" })).toBeTruthy();
  });

  it("remembers the last tab in memory", async () => {
    setup();
    await openPanel();
    await act(async () => {
      fireEvent.click(await screen.findByRole("tab", { name: "Goal" }));
    });
    expect(screen.getByRole("button", { name: "Update goal" })).toBeTruthy();
    await act(async () => {
      fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await openPanel();
    expect((await screen.findByRole("tab", { name: "Goal" })).getAttribute("aria-selected")).toBe(
      "true",
    );
  });

  it("updates a goal from its current progress", async () => {
    setup({ tab: "goal" });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Quick add" }));
    });
    const progress = (await screen.findByLabelText(/Progress/)) as HTMLInputElement;
    expect(progress.value).toBe("20");
    fireEvent.change(progress, { target: { value: "55" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Update goal" }));
    });
    await waitFor(() => expect(goalProgress).toHaveBeenCalled());
    expect(Object.fromEntries(goalProgress.mock.calls[0][1] as FormData)).toMatchObject({
      id: "3",
      progressPercent: "55",
    });
  });

  it("has the metric and check-in submit buttons", async () => {
    setup();
    await openPanel();
    await act(async () => {
      fireEvent.click(await screen.findByRole("tab", { name: "Weight" }));
    });
    fireEvent.change(await screen.findByLabelText(/^Value/), { target: { value: "72" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Log metric" }));
    });
    await waitFor(() => expect(addMetric).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByRole("status").textContent).toContain("Logged weight 72 kg");

    await openPanel();
    await act(async () => {
      fireEvent.click(await screen.findByRole("tab", { name: "Check-in" }));
    });
    expect(screen.getByRole("button", { name: "Save check-in" })).toBeTruthy();
  });

  it("has no accessibility violations on any tab", async () => {
    setup();
    const dialog = await openPanel();
    await screen.findByRole("button", { name: "Log expense" });
    expectNoAxeViolations(await axe(dialog));
    for (const name of ["Weight", "Check-in", "Goal"]) {
      await act(async () => {
        fireEvent.click(screen.getByRole("tab", { name }));
      });
      expectNoAxeViolations(await axe(dialog));
    }
  });
});
