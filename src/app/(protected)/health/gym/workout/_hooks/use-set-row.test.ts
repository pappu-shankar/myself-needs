import { describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { WorkoutSet } from "@/modules/health";
import { fieldsFor } from "../_lib/set-input";
import { useSetRow } from "./use-set-row";

const set = {
  id: 3,
  kind: "working",
  weightKg: 100,
  reps: 5,
  durationSec: null,
  distanceKm: null,
  rir: null,
  rpe: null,
  completed: false,
} as unknown as WorkoutSet;
const fields = fieldsFor("reps", false, "kg");
const [weight, reps] = fields;

function setup(
  over: {
    onSave?: () => Promise<{ ok: boolean }>;
    onComplete?: () => Promise<{ ok: boolean }>;
  } = {},
) {
  const onSave = vi.fn(over.onSave ?? (() => Promise.resolve({ ok: true })));
  const onComplete = vi.fn(over.onComplete ?? (() => Promise.resolve({ ok: true })));
  const hook = renderHook(() =>
    useSetRow({
      set,
      fields,
      mode: "reps",
      effortScale: "rir",
      previous: null,
      onSave,
      onComplete,
    }),
  );
  return { ...hook, onSave, onComplete };
}

describe("useSetRow", () => {
  it("shows the stored value until something is typed", () => {
    const { result } = setup();
    expect(result.current.textOf(weight)).toBe("100");
    act(() => result.current.change(weight, "102.5"));
    expect(result.current.textOf(weight)).toBe("102.5");
  });

  it("saves a changed field on commit and drops the edit once it is saved", async () => {
    const { result, onSave } = setup();
    act(() => result.current.change(reps, "8"));
    await act(async () => result.current.commit(reps));
    expect(onSave).toHaveBeenCalledWith(3, { reps: 8 });
    expect(result.current.textOf(reps)).toBe("5");
  });

  it("does not save an unchanged field", () => {
    const { result, onSave } = setup();
    act(() => result.current.change(reps, "5"));
    act(() => result.current.commit(reps));
    expect(onSave).not.toHaveBeenCalled();
  });

  it("keeps the typed text and flags it when it does not parse; typing again clears the flag", () => {
    const { result, onSave } = setup();
    act(() => result.current.change(reps, "abc"));
    act(() => result.current.commit(reps));
    expect(onSave).not.toHaveBeenCalled();
    expect(result.current.fieldErrors.reps).toBeTruthy();
    act(() => result.current.change(reps, "6"));
    expect(result.current.fieldErrors.reps).toBeUndefined();
  });

  it("logs the set with the typed values on complete", async () => {
    const { result, onComplete } = setup();
    act(() => result.current.change(reps, "7"));
    await act(async () => result.current.complete());
    expect(onComplete).toHaveBeenCalledWith(
      set,
      expect.objectContaining({ reps: 7, weightKg: 100 }),
    );
  });

  it("does not log when a field is invalid", () => {
    const { result, onComplete } = setup();
    act(() => result.current.change(reps, "abc"));
    act(() => result.current.complete());
    expect(onComplete).not.toHaveBeenCalled();
    expect(result.current.fieldErrors.reps).toBeTruthy();
  });

  it("saves effort on the chosen scale, clearing the other", () => {
    const { result, onSave } = setup();
    act(() => result.current.saveEffort("2"));
    expect(onSave).toHaveBeenCalledWith(3, { rir: 2, rpe: null });
    act(() => result.current.saveEffort(""));
    expect(onSave).toHaveBeenLastCalledWith(3, { rir: null, rpe: null });
  });
});
