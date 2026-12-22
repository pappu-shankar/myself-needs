"use client";

import { Calculator, Ellipsis, Trash2 } from "lucide-react";
import { SET_KINDS, SET_KIND_LABELS, formatWeight } from "@/modules/health/contracts";
import type { SetKind, WeightUnit } from "@/modules/health/contracts";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/** The "…" menu of a set row: plates for its weight, set type, delete. */
export function SetOptionsMenu({
  name,
  kind,
  plateWeightKg,
  weightUnit,
  onPlates,
  onKind,
  onDelete,
}: {
  name: string;
  kind: SetKind;
  /** The weight to show plates for; null hides the item. */
  plateWeightKg: number | null;
  weightUnit: WeightUnit;
  onPlates?: (weightKg: number) => void;
  onKind: (kind: SetKind) => void;
  onDelete: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-10"
            aria-label={`${name} options`}
          />
        }
      >
        <Ellipsis aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        {plateWeightKg !== null && (
          <>
            <DropdownMenuItem onClick={() => onPlates?.(plateWeightKg)}>
              <Calculator aria-hidden="true" />
              Plates for {formatWeight(plateWeightKg, weightUnit)}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuGroup>
          <DropdownMenuLabel>Set type</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={kind} onValueChange={(next) => onKind(next as SetKind)}>
            {SET_KINDS.map((kind) => (
              <DropdownMenuRadioItem key={kind} value={kind}>
                {SET_KIND_LABELS[kind]}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={onDelete}>
          <Trash2 aria-hidden="true" />
          Delete set
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
