import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";

/**
 * F-22: gym buttons that call an action keep the page when the connection
 * drops, and say so, instead of the error screen replacing it.
 */

const offline = () => Promise.reject(new TypeError("Failed to fetch"));
const actions = vi.hoisted(() => ({
  setExerciseFavoriteAction: vi.fn(),
  removeCustomExerciseAction: vi.fn(),
  restoreCustomExerciseAction: vi.fn(),
  dismissGymInsightAction: vi.fn(),
  patchGymSettingsAction: vi.fn(),
  endProgramAction: vi.fn(),
  duplicateRoutineAction: vi.fn(),
  archiveRoutineAction: vi.fn(),
  restoreRoutineAction: vi.fn(),
  deleteRoutineAction: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/modules/health/actions/gym/exercises", () => actions);
vi.mock("@/modules/health/actions/gym/insights", () => actions);
vi.mock("@/modules/health/actions/gym/settings", () => actions);
vi.mock("@/modules/health/actions/gym/programs", () => actions);
vi.mock("@/modules/health/actions/gym/routines", () => actions);

const { FavoriteButton } = await import("./library/favorite-button");
const { RemoveExerciseButton } = await import("./library/remove-exercise-button");
const { GymInsights } = await import("./_components/gym-insights");
const { UnitSwitch } = await import("./settings/unit-switch");
const { ActiveProgramActions } = await import("./programs/active-program-actions");
const { RoutineActions } = await import("./routines/routine-actions");

beforeEach(() => {
  for (const action of Object.values(actions)) action.mockReset().mockImplementation(offline);
});

async function expectUnreachable() {
  expect((await screen.findByRole("alert")).textContent).toContain("Couldn't reach the app");
}

describe("gym buttons after a dropped connection", () => {
  it("favourite puts the star back", async () => {
    render(<FavoriteButton id={1} name="Squat" favorite={false} />);
    const star = screen.getByRole("button", { name: "Favorite Squat" });
    fireEvent.click(star);
    await vi.waitFor(() => expect(actions.setExerciseFavoriteAction).toHaveBeenCalled());
    await vi.waitFor(() => expect(star).toHaveAttribute("aria-pressed", "false"));
  });

  it("restore and remove an exercise", async () => {
    const { unmount } = render(<RemoveExerciseButton id={1} name="Squat" archived />);
    fireEvent.click(screen.getByRole("button", { name: "Restore" }));
    await expectUnreachable();
    unmount();

    render(<RemoveExerciseButton id={1} name="Squat" archived={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Remove" }));
    await expectUnreachable();
  });

  it("dismiss an insight", async () => {
    render(
      <GymInsights
        insights={[
          { id: "a", category: "progress", severity: "info", message: "Up 5 kg", link: "/x" },
        ]}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    await expectUnreachable();
  });

  it("switch the weight unit", async () => {
    render(<UnitSwitch unit="kg" />);
    fireEvent.click(screen.getByRole("radio", { name: "lb" }));
    await expectUnreachable();
  });

  it("end a program", async () => {
    render(<ActiveProgramActions id={1} name="5/3/1" />);
    fireEvent.click(screen.getByRole("button", { name: "End 5/3/1 as completed" }));
    await expectUnreachable();
  });

  it("duplicate, archive and restore a routine", async () => {
    const { unmount } = render(<RoutineActions id={1} name="Push" archived={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Duplicate Push" }));
    await expectUnreachable();
    fireEvent.click(screen.getByRole("button", { name: "Archive Push" }));
    await expectUnreachable();
    unmount();
    render(<RoutineActions id={1} name="Push" archived />);
    fireEvent.click(screen.getByRole("button", { name: "Restore Push" }));
    await expectUnreachable();
  });
});
