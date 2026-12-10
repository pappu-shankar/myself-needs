"use client";

import { useId } from "react";
import { Check } from "lucide-react";
import type { WorkoutDetailEntry, WorkoutSet } from "@/modules/health";
import {
  SET_KIND_LABELS,
  type EffortScale,
  type ExerciseMode,
  type SetKind,
  type WeightUnit,
} from "@/modules/health/contracts";
import type { ExerciseSession, SetRecord } from "@/modules/health/contracts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SetOptionsMenu } from "./set-options-menu";
import { cn } from "@/lib/utils";
import { effortOn, effortOptions, fieldsFor, type FieldSpec } from "../_lib/set-input";
import { plateWeight } from "../_lib/set-edit";
import { useSetRow } from "../_hooks/use-set-row";
import { formatSetBrief, previousSetFor } from "../_lib/history";
import { setLabels, speedAndPace } from "../_lib/format";
import type { ActionResult, CompleteExtras, SetValues } from "../_hooks/use-workout-sets";
import { NativeSelect } from "@/components/ui/native-select";

/**
 * Editable set rows, shared by the live logger and history editing. Typing
 * stays local; a field saves when it loses focus, the effort picker and set
 * type save on change, and ✓ logs the set with whatever is on screen (an
 * empty field falls back to last session's value shown as its placeholder).
 */

const GRID_WITH_EFFORT =
  "grid grid-cols-[1.75rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.85fr)_2.5rem_2.5rem] items-center gap-1.5";
const GRID_NO_EFFORT =
  "grid grid-cols-[1.75rem_minmax(0,1fr)_minmax(0,1fr)_2.5rem_2.5rem] items-center gap-1.5";

const KIND_BADGE: Partial<Record<SetKind, "secondary" | "outline" | "default">> = {
  warmup: "secondary",
  amrap: "default",
  drop: "outline",
  failure: "outline",
};

export interface SetHandlers {
  onSave: (setId: number, values: SetValues) => Promise<ActionResult>;
  onComplete: (
    set: WorkoutSet,
    values: SetValues,
    extras?: CompleteExtras,
  ) => Promise<ActionResult>;
  onUncomplete: (setId: number) => void;
  onDelete: (setId: number) => void;
  /** Opens the plate calculator for a weight (barbell work only). */
  onPlates?: (weightKg: number) => void;
}

interface SetListProps extends SetHandlers {
  entry: Pick<WorkoutDetailEntry, "id" | "mode" | "isBodyweight" | "sets">;
  effortScale: EffortScale;
  /** Last time's session, for "Last: …" and placeholders; omit in history. */
  previousSession?: ExerciseSession | null;
  /** Error messages keyed `set:<id>`. */
  errors: Record<string, string>;
  /** Display/input unit for weights; values stay kg. */
  weightUnit?: WeightUnit;
}

/** Column headings + one row per set. */
export function SetList({
  entry,
  effortScale,
  previousSession = null,
  errors,
  weightUnit = "kg",
  ...handlers
}: SetListProps) {
  const fields = fieldsFor(entry.mode, entry.isBodyweight, weightUnit);
  const showEffort = effortScale !== "none";
  const labels = setLabels(entry.sets);
  if (entry.sets.length === 0) {
    return <p className="text-sm text-muted-foreground">No sets yet — add one below.</p>;
  }
  return (
    <div>
      <div
        aria-hidden="true"
        className={cn(
          showEffort ? GRID_WITH_EFFORT : GRID_NO_EFFORT,
          "px-1 pb-1 text-center text-xs font-medium text-muted-foreground",
        )}
      >
        <span>Set</span>
        <span>{fields[0].column}</span>
        <span>{fields[1].column}</span>
        {showEffort && <span>{effortScale.toUpperCase()}</span>}
        <span>Done</span>
        <span />
      </div>
      <ol className="flex flex-col gap-1">
        {entry.sets.map((set, index) => (
          <SetRow
            key={set.id}
            set={set}
            label={labels[index].label}
            name={labels[index].name}
            mode={entry.mode}
            isBodyweight={entry.isBodyweight}
            fields={fields}
            weightUnit={weightUnit}
            effortScale={effortScale}
            previous={previousSetFor(previousSession, entry.sets, index)}
            error={errors[`set:${set.id}`]}
            {...handlers}
          />
        ))}
      </ol>
    </div>
  );
}

interface SetRowProps extends SetHandlers {
  set: WorkoutSet;
  label: string;
  name: string;
  mode: ExerciseMode;
  isBodyweight: boolean;
  fields: [FieldSpec, FieldSpec];
  weightUnit: WeightUnit;
  effortScale: EffortScale;
  previous: SetRecord | null;
  error?: string;
}

function SetRow({
  set,
  label,
  name,
  mode,
  isBodyweight,
  fields,
  weightUnit,
  effortScale,
  previous,
  error,
  onSave,
  onComplete,
  onUncomplete,
  onDelete,
  onPlates,
}: SetRowProps) {
  const errorId = useId();
  const { textOf, fieldErrors, change, commit, complete, saveEffort } = useSetRow({
    set,
    fields,
    mode,
    effortScale,
    previous,
    onSave,
    onComplete,
  });

  const currentWeight = plateWeight(fields, textOf, previous);
  const canPlate =
    Boolean(onPlates) && !isBodyweight && currentWeight !== null && currentWeight > 0;

  const effort = effortScale === "none" ? null : effortOn(effortScale, set);
  const problemText = Object.values(fieldErrors).filter(Boolean).join(" ");
  const messages = [problemText, error].filter(Boolean).join(" ");
  const pace =
    mode === "cardio" && set.completed ? speedAndPace(set.distanceKm, set.durationSec) : null;
  const showMeta =
    set.kind !== "working" ||
    previous !== null ||
    pace !== null ||
    set.trackedBy === "camera" ||
    messages !== "";

  return (
    <li
      className={cn(
        "rounded-lg px-1 py-1 transition-colors",
        set.completed ? "bg-primary/10" : "bg-transparent",
      )}
    >
      <div className={effortScale !== "none" ? GRID_WITH_EFFORT : GRID_NO_EFFORT}>
        <span
          aria-hidden="true"
          className={cn(
            "text-center text-sm font-semibold tabular-nums",
            set.completed ? "text-primary" : "text-muted-foreground",
          )}
        >
          {label}
        </span>
        {fields.map((spec) => (
          <Input
            key={spec.field}
            type="text"
            inputMode={spec.inputMode}
            enterKeyHint="done"
            autoComplete="off"
            aria-label={`${name} ${spec.label}`}
            aria-invalid={fieldErrors[spec.field] ? true : undefined}
            aria-describedby={messages ? errorId : undefined}
            value={textOf(spec)}
            placeholder={previous ? spec.format(previous[spec.field]) : undefined}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => change(spec, e.target.value)}
            onBlur={() => commit(spec)}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
            className="h-10 px-1 text-center tabular-nums"
          />
        ))}
        {effortScale !== "none" && (
          <NativeSelect
            aria-label={`${name} ${effortScale === "rir" ? "reps in reserve" : "RPE"}`}
            value={effort === null ? "" : String(effort)}
            onChange={(e) => saveEffort(e.target.value)}
            className="w-full min-w-0"
          >
            <option value="">–</option>
            {effortOptions(effortScale, effort).map((option) => (
              <option key={option} value={String(option)}>
                {option}
              </option>
            ))}
          </NativeSelect>
        )}
        <Button
          type="button"
          variant={set.completed ? "default" : "outline"}
          size="icon"
          className="size-10"
          aria-pressed={set.completed}
          aria-label={`${name} done`}
          onClick={() => (set.completed ? onUncomplete(set.id) : complete())}
        >
          <Check className="size-5" aria-hidden="true" />
        </Button>
        <SetOptionsMenu
          name={name}
          kind={set.kind}
          plateWeightKg={canPlate ? currentWeight : null}
          weightUnit={weightUnit}
          onPlates={onPlates}
          onKind={(kind) => void onSave(set.id, { kind })}
          onDelete={() => onDelete(set.id)}
        />
      </div>
      {showMeta && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 pl-[2.125rem] text-xs text-muted-foreground">
          {set.kind !== "working" && (
            <Badge variant={KIND_BADGE[set.kind] ?? "outline"}>{SET_KIND_LABELS[set.kind]}</Badge>
          )}
          {pace && <span className="tabular-nums">{pace}</span>}
          {previous && (
            <span className="tabular-nums">
              Last: {formatSetBrief(previous, mode, isBodyweight, { weightUnit })}
            </span>
          )}
          {set.trackedBy === "camera" && (
            <span className="tabular-nums">
              Counted by camera
              {set.romScore !== null ? ` · ROM ${Math.round(set.romScore)}%` : ""}
            </span>
          )}
          {messages && (
            <span id={errorId} role="alert" className="text-destructive">
              {messages}
            </span>
          )}
        </div>
      )}
    </li>
  );
}
