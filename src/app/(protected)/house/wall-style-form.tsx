"use client";

import { useState } from "react";
import { addWallStyleAction, updateWallStyleAction } from "@/modules/house/actions/wall-styles";
import type { ActionState } from "@/modules/core/action/types";
import { useActionSuccess } from "@/lib/use-action-success";
import {
  WALL_SIDES,
  WALL_STYLES,
  type WallSide,
  type WallStyleValue,
} from "@/modules/house/contracts";
import { Button } from "@/components/ui/button";
import { FormNotice } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { FormField, FormFieldAction } from "@/components/ui/form-field";
import { ColorSwatchPicker } from "@/components/ui/color-swatch-picker";
import { NativeSelect } from "@/components/ui/native-select";
import { useSafeActionState } from "@/lib/use-safe-action-state";

const initialState: ActionState = {};

const WALL_LABELS: Record<WallSide, string> = {
  north: "North",
  south: "South",
  east: "East",
  west: "West",
};

const STYLE_LABELS: Record<WallStyleValue, string> = {
  open: "Open (no wall)",
  railing: "Railing",
  painted: "Painted (solid, different color)",
};

export interface WallStyleFormValues {
  id: number;
  wall: WallSide;
  style: WallStyleValue;
  railingHeight: number | null;
  color: string | null;
  notes: string | null;
}

export function WallStyleForm({
  roomId,
  wallStyle,
  onSuccess,
}: {
  roomId: number;
  wallStyle?: WallStyleFormValues;
  onSuccess?: () => void;
}) {
  const action = wallStyle ? updateWallStyleAction : addWallStyleAction;
  const [state, formAction, isPending] = useSafeActionState(action, initialState);
  // Captured once on mount — see room-form.tsx for why.
  const [initial] = useState(wallStyle);
  const [style, setStyle] = useState<WallStyleValue>(initial?.style ?? "railing");

  useActionSuccess(state, () => onSuccess?.());

  return (
    <form action={formAction} className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="roomId" value={roomId} />
      <FormField label="Wall" htmlFor="wallStyleWall">
        <NativeSelect name="wall" id="wallStyleWall" defaultValue={initial?.wall ?? "north"}>
          {WALL_SIDES.map((w) => (
            <option key={w} value={w}>
              {WALL_LABELS[w]}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField
        label="Style"
        htmlFor="wallStyleStyle"
        hint="The default (no override) is a solid wall"
      >
        <NativeSelect
          name="style"
          id="wallStyleStyle"
          value={style}
          onChange={(e) => setStyle(e.target.value as WallStyleValue)}
        >
          {WALL_STYLES.map((s) => (
            <option key={s} value={s}>
              {STYLE_LABELS[s]}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      {style === "railing" && (
        <FormField
          label="Railing height (m)"
          htmlFor="wallStyleRailingHeight"
          hint="Optional — default ~1m"
        >
          <Input
            type="number"
            step="any"
            name="railingHeight"
            id="wallStyleRailingHeight"
            defaultValue={initial?.railingHeight ?? undefined}
            className="tabular-nums"
          />
        </FormField>
      )}
      {style === "painted" && (
        <FormField label="Color" htmlFor="wallStyleColor">
          <ColorSwatchPicker
            name="color"
            id="wallStyleColor"
            defaultValue={initial?.color ?? undefined}
          />
        </FormField>
      )}
      <FormField label="Notes" htmlFor="wallStyleNotes" hint="Optional" className="sm:col-span-2">
        <Input
          type="text"
          name="notes"
          id="wallStyleNotes"
          defaultValue={initial?.notes ?? undefined}
        />
      </FormField>
      <FormFieldAction label={wallStyle ? "Save changes" : "Add wall style"}>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : wallStyle ? "Save changes" : "Add wall style"}
        </Button>
      </FormFieldAction>
      <FormNotice error={state.error} className="sm:col-span-2" />
    </form>
  );
}
