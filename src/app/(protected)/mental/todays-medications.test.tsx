import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NoticesProvider } from "@/components/shell/notices";

const logDose = vi.fn();
vi.mock("@/modules/mental/actions/medications", () => ({
  logDoseInstantAction: (input: unknown) => logDose(input),
}));

import { TodaysMedications } from "./todays-medications";

const medications = [
  { id: 7, name: "Aspirin", dosage: "75mg", frequency: "daily", dosesLoggedToday: 1 },
];

function setup() {
  return render(
    <NoticesProvider>
      <TodaysMedications medications={medications} today="2026-02-01" />
    </NoticesProvider>,
  );
}

describe("mental todays medications", () => {
  beforeEach(() => logDose.mockReset());

  it("shows the new dose count before the server answers, and logs once on a double tap", async () => {
    let finish!: (v: { ok: boolean }) => void;
    logDose.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    setup();

    const button = screen.getByRole("button", { name: "Log dose" });
    fireEvent.click(button);
    await waitFor(() => expect(screen.getByRole("status").textContent).toContain("2 doses"));
    fireEvent.click(screen.getByRole("button", { name: "Log dose" }));
    expect(logDose).toHaveBeenCalledTimes(1);
    expect(logDose).toHaveBeenCalledWith({ medicationId: 7, date: "2026-02-01" });
    finish({ ok: true });
  });

  it("restores the count and says why when the server refuses", async () => {
    logDose.mockResolvedValue({ error: "The medication no longer exists." });
    setup();

    fireEvent.click(screen.getByRole("button", { name: "Log dose" }));
    expect((await screen.findByRole("alert")).textContent).toContain("no longer exists");
    await waitFor(() =>
      expect(screen.getByText(/dose.* logged today/).textContent).toContain("1 dose logged"),
    );
  });
});
