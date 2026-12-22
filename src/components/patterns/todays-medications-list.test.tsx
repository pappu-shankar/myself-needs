import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NoticesProvider } from "@/components/shell/notices";
import { TodaysMedicationsList, type TodaysMedicationItem } from "./todays-medications-list";

const medications: TodaysMedicationItem[] = [
  { id: 7, name: "Aspirin", dosage: "75mg", frequency: "daily", dosesLoggedToday: 0 },
  { id: 9, name: "Vitamin D", dosage: null, frequency: null, dosesLoggedToday: 2 },
];

function setup(items: readonly TodaysMedicationItem[], onLogDose = vi.fn()) {
  render(
    <NoticesProvider>
      <TodaysMedicationsList medications={items} onLogDose={onLogDose} />
    </NoticesProvider>,
  );
  return onLogDose;
}

describe("TodaysMedicationsList", () => {
  it("offers the first step when nothing is active", () => {
    setup([]);
    expect(screen.getByText("No medications today")).toBeTruthy();
    expect(screen.getByText("Add one to start tracking doses.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Log dose" })).toBeNull();
  });

  it("shows dosage and frequency, a dash when both are missing, and today's count", () => {
    setup(medications);
    expect(screen.getByText(/75mg · daily/)).toBeTruthy();
    const vitamin = screen.getByText("Vitamin D").closest("li")!;
    expect(vitamin.textContent).toContain("—");
    expect(vitamin.textContent).toContain("2 doses logged today");
  });

  it("stacks the row on a phone and lines it up from the small breakpoint", () => {
    setup(medications);
    const row = screen.getByText("Aspirin").closest("li")!;
    expect(row.className).toContain("flex-col");
    expect(row.className).toContain("sm:flex-row");
    const button = row.querySelector("button")!;
    expect(button.className).toContain("w-full");
    expect(button.className).toContain("sm:w-auto");
  });

  it("logs a dose for the row's medication and shows it at once", async () => {
    const onLogDose = setup(medications, vi.fn().mockResolvedValue({ ok: true }));
    const row = screen.getByText("Aspirin").closest("li")!;
    fireEvent.click(row.querySelector("button")!);
    expect(onLogDose).toHaveBeenCalledWith(7);
    await waitFor(() => expect(row.textContent).toContain("1 dose logged today"));
  });
});
