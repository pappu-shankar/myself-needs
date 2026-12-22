"use client";

import {
  updateExerciseNotesAction,
  type UpdateExerciseNotesState,
} from "@/modules/health/actions/gym/exercises";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Textarea } from "@/components/ui/textarea";
import { useSafeActionState } from "@/lib/use-safe-action-state";

const initialState: UpdateExerciseNotesState = {};

export function NotesForm({ id, notes }: { id: number; notes: string | null }) {
  const [state, formAction, isPending] = useSafeActionState(
    updateExerciseNotesAction,
    initialState,
  );

  return (
    <form action={formAction} className="grid gap-3">
      <input type="hidden" name="id" value={id} />
      <FormField
        label="Notes"
        htmlFor={`notes-${id}`}
        hint="Seat height, grip, cues — shown only to you. Leave blank to clear."
        error={state.fieldErrors?.notes?.[0]}
      >
        <Textarea
          name="notes"
          rows={3}
          maxLength={2000}
          defaultValue={state.values?.notes ?? notes ?? ""}
          className="w-full"
        />
      </FormField>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isPending} className="w-fit">
          {isPending ? "Saving…" : "Save notes"}
        </Button>
        {state.ok && (
          <p role="status" className="text-sm text-muted-foreground">
            Saved.
          </p>
        )}
        {state.error && (
          <p role="alert" className="text-sm text-destructive">
            {state.error}
          </p>
        )}
      </div>
    </form>
  );
}
