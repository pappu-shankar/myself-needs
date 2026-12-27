"use client";

import { useState } from "react";
import type { ActionState } from "@/modules/core/action/types";
import { keepFormValues } from "@/lib/keep-form-values";
import { useActionSuccess } from "@/lib/use-action-success";
import { useSafeActionState } from "@/lib/use-safe-action-state";
import { FormNotice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormField, FormFieldAction } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { MATERIAL_FINISHES, type MaterialFinish } from "@/modules/house/contracts";

/*
 * The pieces every house add/edit form shares: the action wiring, the
 * two-column grid, metre inputs, the position pair, notes and the submit row.
 * Each form keeps its own ids, so labels and tests stay as they were.
 */

type FormAction<T> = (state: ActionState<T>, formData: FormData) => Promise<ActionState<T>>;

/**
 * Picks the add or update action, and captures the record once on mount: a
 * revalidation that lands while the dialog is closing after a save must not
 * reach back into inputs that already hold their `defaultValue`.
 */
export function useRecordForm<Values, T>(
  record: Values | undefined,
  actions: { add: FormAction<T>; update: FormAction<T> },
  onSuccess?: () => void,
) {
  const [state, formAction, isPending] = useSafeActionState<ActionState<T>, FormData>(
    record ? actions.update : actions.add,
    {},
  );
  const [initial] = useState(record);
  useActionSuccess(state, () => onSuccess?.());
  return { initial, state, formAction, isPending, editing: record !== undefined };
}

/** The form element: two columns from `sm`, the record's id and its parent's id hidden. */
export function RecordForm({
  action,
  id,
  parent,
  children,
}: {
  action: (formData: FormData) => void;
  id?: number;
  parent?: { name: string; value: number };
  children: React.ReactNode;
}) {
  return (
    // Every house form is in a dialog that closes on success.
    <form
      ref={keepFormValues}
      action={action}
      className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2"
    >
      {id !== undefined && <input type="hidden" name="id" value={id} />}
      {parent && <input type="hidden" name={parent.name} value={parent.value} />}
      {children}
    </form>
  );
}

/** A number in a form, metres unless the label says otherwise; blank stays blank. */
export function NumberField({
  label,
  id,
  name,
  defaultValue,
  hint,
  required,
  integer,
  className,
}: {
  label: string;
  id: string;
  name: string;
  defaultValue?: number | null;
  hint?: string;
  required?: boolean;
  /** Whole numbers only (the browser's default step of 1). */
  integer?: boolean;
  className?: string;
}) {
  return (
    <FormField label={label} htmlFor={id} hint={hint} className={className}>
      <Input
        type="number"
        step={integer ? undefined : "any"}
        name={name}
        id={id}
        defaultValue={defaultValue ?? undefined}
        className="tabular-nums"
        required={required}
      />
    </FormField>
  );
}

/** Position X and Z, in metres from `origin`. Ids are `<idPrefix>X` and `<idPrefix>Z`. */
export function PositionFields({
  idPrefix,
  x,
  z,
  hint,
}: {
  idPrefix: string;
  x?: number;
  z?: number;
  hint: string;
}) {
  return (
    <>
      <NumberField
        label="Position X (m)"
        id={`${idPrefix}X`}
        name="x"
        defaultValue={x ?? 0}
        hint={hint}
      />
      <NumberField
        label="Position Z (m)"
        id={`${idPrefix}Z`}
        name="z"
        defaultValue={z ?? 0}
        hint={hint}
      />
    </>
  );
}

/** Optional notes, across both columns unless `fullWidth` is false. */
export function NotesField({
  id,
  defaultValue,
  fullWidth = true,
}: {
  id: string;
  defaultValue?: string | null;
  fullWidth?: boolean;
}) {
  return (
    <FormField
      label="Notes"
      htmlFor={id}
      hint="Optional"
      className={fullWidth ? "sm:col-span-2" : undefined}
    >
      <Input type="text" name="notes" id={id} defaultValue={defaultValue ?? undefined} />
    </FormField>
  );
}

const MATERIAL_LABELS: Record<MaterialFinish, string> = {
  matte: "Matte",
  satin: "Satin",
  gloss: "Gloss",
  metal: "Metal",
};

/** An optional surface finish; blank means the viewer's default. */
export function MaterialField({
  id,
  defaultValue,
  hint = "Optional",
}: {
  id: string;
  defaultValue?: MaterialFinish | null;
  hint?: string;
}) {
  return (
    <FormField label="Material" htmlFor={id} hint={hint}>
      <NativeSelect name="material" id={id} defaultValue={defaultValue ?? ""}>
        <option value="">Default</option>
        {MATERIAL_FINISHES.map((m) => (
          <option key={m} value={m}>
            {MATERIAL_LABELS[m]}
          </option>
        ))}
      </NativeSelect>
    </FormField>
  );
}

/** The submit button, lined up with the inputs, then the action's error. */
export function RecordFormFooter({
  editing,
  addLabel,
  isPending,
  error,
}: {
  editing: boolean;
  addLabel: string;
  isPending: boolean;
  error?: string;
}) {
  const label = editing ? "Save changes" : addLabel;
  return (
    <>
      <FormFieldAction label={label}>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : label}
        </Button>
      </FormFieldAction>
      <FormNotice error={error} className="sm:col-span-2" />
    </>
  );
}
