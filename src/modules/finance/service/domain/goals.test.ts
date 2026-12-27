import { beforeEach, afterEach, describe, expect, it } from "vitest";
import { setupTestDb, teardownTestDb } from "@/test/db";
import { DomainError } from "@/modules/core/errors";
import { createHolding } from "./investments";
import { toUnitsScaled } from "../utility/units";
import {
  archiveGoalById,
  createGoal,
  deleteGoalById,
  getGoal,
  getGoals,
  unarchiveGoalById,
} from "./goals";

beforeEach(setupTestDb);
afterEach(teardownTestDb);

describe("goal lifecycle", () => {
  it("archives a goal out of the list and restores it", () => {
    const goal = createGoal({ name: "House", targetAmountMinor: 100_000 });

    archiveGoalById(goal.id);
    expect(getGoals().map((g) => g.id)).toEqual([]);
    expect(getGoals({ includeArchived: true }).map((g) => g.id)).toEqual([goal.id]);
    expect(getGoal(goal.id)?.archivedAt).not.toBeNull();

    unarchiveGoalById(goal.id);
    expect(getGoals().map((g) => g.id)).toEqual([goal.id]);
    expect(getGoal(goal.id)?.archivedAt).toBeNull();
  });

  it("archives a goal even when holdings are linked to it", () => {
    const goal = createGoal({ name: "House", targetAmountMinor: 100_000 });
    createHolding({
      type: "equity",
      name: "Fund",
      unitsScaled: toUnitsScaled(1),
      linkedGoalId: goal.id,
    });

    archiveGoalById(goal.id);
    expect(getGoal(goal.id)?.archivedAt).not.toBeNull();
  });

  it("deletes a goal nothing refers to", () => {
    const goal = createGoal({ name: "Trip", targetAmountMinor: 100_000 });
    deleteGoalById(goal.id);
    expect(getGoal(goal.id)).toBeNull();
  });

  it("refuses to delete a goal a holding is linked to, and says to archive it", () => {
    const goal = createGoal({ name: "House", targetAmountMinor: 100_000 });
    createHolding({
      type: "equity",
      name: "Fund",
      unitsScaled: toUnitsScaled(1),
      linkedGoalId: goal.id,
    });

    expect(() => deleteGoalById(goal.id)).toThrow(DomainError);
    expect(() => deleteGoalById(goal.id)).toThrow(/Archive it instead/);
    expect(getGoal(goal.id)).not.toBeNull();
  });

  it("says when the goal no longer exists", () => {
    expect(() => archiveGoalById(999)).toThrow(DomainError);
    expect(() => unarchiveGoalById(999)).toThrow(DomainError);
    expect(() => deleteGoalById(999)).toThrow(DomainError);
  });
});
