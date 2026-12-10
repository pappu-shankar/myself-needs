"use client";

import { useState } from "react";
import { addFixtureAction, updateFixtureAction } from "@/modules/house/actions/fixtures";
import type { ActionState } from "@/modules/core/action/types";
import { useActionSuccess } from "@/lib/use-action-success";
import { FIXTURE_CATEGORIES, type FixtureCategory } from "@/modules/house/contracts";
import { Button } from "@/components/ui/button";
import { FormNotice } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { FormField, FormFieldAction } from "@/components/ui/form-field";
import { NativeSelect } from "@/components/ui/native-select";
import { useSafeActionState } from "@/lib/use-safe-action-state";

const initialState: ActionState = {};

const CATEGORY_LABELS: Record<FixtureCategory, string> = {
  water_inlet: "Water inlet",
  sump: "Sump",
  septic_tank: "Septic tank",
  overhead_tank: "Overhead tank",
  drain_outlet: "Drain outlet",
  electrical_panel: "Electrical panel",
  other: "Other",
};

export interface FixtureFormValues {
  id: number;
  name: string;
  category: FixtureCategory;
  x: number;
  z: number;
  notes: string | null;
}

export function FixtureForm({
  floorId,
  fixture,
  onSuccess,
}: {
  floorId: number;
  fixture?: FixtureFormValues;
  onSuccess?: () => void;
}) {
  const action = fixture ? updateFixtureAction : addFixtureAction;
  const [state, formAction, isPending] = useSafeActionState(action, initialState);
  // Captured once on mount — see room-form.tsx for why.
  const [initial] = useState(fixture);

  useActionSuccess(state, () => onSuccess?.());

  return (
    <form action={formAction} className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="floorId" value={floorId} />
      <FormField label="Name" htmlFor="fixtureName">
        <Input type="text" name="name" id="fixtureName" defaultValue={initial?.name} required />
      </FormField>
      <FormField label="Category" htmlFor="fixtureCategory">
        <NativeSelect
          name="category"
          id="fixtureCategory"
          defaultValue={initial?.category ?? "water_inlet"}
        >
          {FIXTURE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <div />
      <FormField label="Position X (m)" htmlFor="fixtureX" hint="From the floor's origin corner">
        <Input
          type="number"
          step="any"
          name="x"
          id="fixtureX"
          defaultValue={initial?.x ?? 0}
          className="tabular-nums"
        />
      </FormField>
      <FormField label="Position Z (m)" htmlFor="fixtureZ" hint="From the floor's origin corner">
        <Input
          type="number"
          step="any"
          name="z"
          id="fixtureZ"
          defaultValue={initial?.z ?? 0}
          className="tabular-nums"
        />
      </FormField>
      <div />
      <FormField label="Notes" htmlFor="fixtureNotes" hint="Optional" className="sm:col-span-2">
        <Input
          type="text"
          name="notes"
          id="fixtureNotes"
          defaultValue={initial?.notes ?? undefined}
        />
      </FormField>
      <FormFieldAction label={fixture ? "Save changes" : "Add fixture"}>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : fixture ? "Save changes" : "Add fixture"}
        </Button>
      </FormFieldAction>
      <FormNotice error={state.error} className="sm:col-span-2" />
    </form>
  );
}
