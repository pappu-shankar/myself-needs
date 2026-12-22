"use client";

import {
  clearLandmarkOverrideAction,
  setLandmarkOverrideAction,
} from "@/modules/health/actions/gym/landmarks";
import type { ActionState } from "@/modules/core/action/types";
import type { VolumeLandmark } from "@/modules/health/contracts";
import { MUSCLES, MUSCLE_LABELS, type Muscle } from "@/modules/health/contracts";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useSafeActionState } from "@/lib/use-safe-action-state";
import { useRunAction } from "@/lib/use-run-action";

const FIELDS = [
  ["mev", "MEV"],
  ["mavLow", "MAV from"],
  ["mavHigh", "MAV to"],
  ["mrv", "MRV"],
] as const;

const initialState: ActionState = {};

function LandmarkRow({
  muscle,
  value,
  overridden,
}: {
  muscle: Muscle;
  value: VolumeLandmark;
  overridden: boolean;
}) {
  const [state, formAction, isPending] = useSafeActionState(
    setLandmarkOverrideAction,
    initialState,
  );
  const reset = useRunAction();
  const label = MUSCLE_LABELS[muscle];

  return (
    <li className="border-b border-border py-3 last:border-0">
      <form
        key={`${value.mev}-${value.mavLow}-${value.mavHigh}-${value.mrv}`}
        action={formAction}
        className="flex flex-wrap items-end gap-2"
      >
        <input type="hidden" name="muscle" value={muscle} />
        <span className="w-28 text-sm font-medium">
          {label}
          {overridden && <span className="block text-xs text-muted-foreground">custom</span>}
        </span>
        {FIELDS.map(([name, short]) => (
          <label key={name} className="flex flex-col gap-1 text-xs">
            <span className="text-muted-foreground">{short}</span>
            <Input
              type="number"
              name={name}
              min={0}
              max={60}
              defaultValue={value[name]}
              aria-label={`${label} ${short}`}
              className="w-16 tabular-nums"
            />
          </label>
        ))}
        <Button type="submit" size="sm" variant="outline" disabled={isPending}>
          Save
        </Button>
        {overridden && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={reset.pending}
            onClick={() => reset.run(() => clearLandmarkOverrideAction({ muscle }))}
          >
            Reset
          </Button>
        )}
        {(state.error || reset.error) && (
          <p role="alert" className="w-full text-sm text-destructive">
            {state.error || reset.error}
          </p>
        )}
      </form>
    </li>
  );
}

/** One editable row per muscle: the override when set, else the default. */
export function LandmarkOverrides({
  defaults,
  overrides,
}: {
  defaults: Record<Muscle, VolumeLandmark>;
  overrides: Partial<Record<Muscle, VolumeLandmark>>;
}) {
  return (
    <ul>
      {MUSCLES.map((muscle) => (
        <LandmarkRow
          key={muscle}
          muscle={muscle}
          value={overrides[muscle] ?? defaults[muscle]}
          overridden={overrides[muscle] !== undefined}
        />
      ))}
    </ul>
  );
}
