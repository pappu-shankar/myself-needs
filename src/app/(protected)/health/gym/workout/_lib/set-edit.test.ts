import { describe, expect, it } from "vitest";
import { buildCompletion, dropSavedEdits, isUnchanged, plateWeight } from "./set-edit";
import { fieldsFor } from "./set-input";

const kgFields = fieldsFor("reps", false, "kg");
const lbFields = fieldsFor("reps", false, "lb");
const set = { weightKg: 100, reps: 5, durationSec: null, distanceKm: null };

describe("dropSavedEdits", () => {
  it("drops an edit that was saved", () => {
    expect(dropSavedEdits({ reps: "8", weightKg: "60" }, { reps: "8" })).toEqual({
      weightKg: "60",
    });
  });

  it("keeps an edit the user has typed over since", () => {
    expect(dropSavedEdits({ reps: "9" }, { reps: "8" })).toEqual({ reps: "9" });
  });
});

describe("isUnchanged", () => {
  it("compares weights as shown, so retyping in pounds does not nudge the stored kg", () => {
    const weight = lbFields.find((f) => f.field === "weightKg")!;
    expect(isUnchanged(weight, 100.0004, set)).toBe(true);
    expect(isUnchanged(weight, 90, set)).toBe(false);
  });

  it("compares other fields exactly", () => {
    const reps = kgFields.find((f) => f.field === "reps")!;
    expect(isUnchanged(reps, 5, set)).toBe(true);
    expect(isUnchanged(reps, 6, set)).toBe(false);
    expect(isUnchanged(reps, null, set)).toBe(false);
  });
});

describe("buildCompletion", () => {
  const previous = { weightKg: 97.5, reps: 6, durationSec: null, distanceKm: null };

  it("sends stored values for untouched fields", () => {
    const { values, problems } = buildCompletion({
      fields: kgFields,
      edits: {},
      set,
      previous,
      mode: "reps",
    });
    expect(values).toMatchObject({ weightKg: 100, reps: 5 });
    expect(problems).toEqual({});
  });

  it("uses what was typed, and falls back to last time for a cleared field", () => {
    const { values } = buildCompletion({
      fields: kgFields,
      edits: { weightKg: "", reps: "8" },
      set,
      previous,
      mode: "reps",
    });
    expect(values).toMatchObject({ weightKg: 97.5, reps: 8 });
  });

  it("reports text that does not parse", () => {
    const { problems } = buildCompletion({
      fields: kgFields,
      edits: { reps: "abc" },
      set,
      previous: null,
      mode: "reps",
    });
    expect(problems.reps).toBeTruthy();
  });

  it("asks for the amount when there is none anywhere", () => {
    const empty = { weightKg: null, reps: null, durationSec: null, distanceKm: null };
    const reps = buildCompletion({
      fields: kgFields,
      edits: {},
      set: empty,
      previous: null,
      mode: "reps",
    });
    expect(reps.problems.reps).toBe("Enter the reps you did first.");
    const timed = buildCompletion({
      fields: fieldsFor("time", false, "kg"),
      edits: {},
      set: empty,
      previous: null,
      mode: "time",
    });
    expect(timed.problems.durationSec).toBe("Enter how long it took first.");
  });
});

describe("plateWeight", () => {
  const textOf = (text: string) => () => text;

  it("prefers the typed weight, else last time's", () => {
    expect(plateWeight(kgFields, textOf("82.5"), { weightKg: 60 })).toBe(82.5);
    expect(plateWeight(kgFields, textOf(""), { weightKg: 60 })).toBe(60);
    expect(plateWeight(kgFields, textOf(""), null)).toBeNull();
  });

  it("ignores text that is not a weight", () => {
    expect(plateWeight(kgFields, textOf("abc"), { weightKg: 60 })).toBe(60);
  });
});
