"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import type { ActionState } from "@/modules/core/action/types";
import { deleteProgramAction } from "@/modules/health/actions/gym/programs";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

interface ConfirmDeleteButtonProps {
  /** Accessible name of the trigger, e.g. "Delete Summer block". */
  label: string;
  title: string;
  description: string;
  onConfirm: () => Promise<ActionState<unknown>>;
  /** Show the label as visible text instead of an icon-only button. */
  text?: string;
}

export function ConfirmDeleteButton({
  label,
  title,
  description,
  onConfirm,
  text,
}: ConfirmDeleteButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        size={text ? "sm" : "icon-sm"}
        variant="destructive"
        aria-label={label}
        onClick={() => setOpen(true)}
      >
        <Trash2 aria-hidden="true" />
        {text}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={title}
        description={description}
        confirmLabel="Delete"
        onConfirm={async () => {
          const result = await onConfirm();
          if (!result.ok)
            throw new Error(result.error ?? "Something went wrong. Please try again.");
        }}
      />
    </>
  );
}

/** Server pages can't pass functions to client components, so programs get their own wrapper. */
export function DeleteProgramButton({ id, name }: { id: number; name: string }) {
  return (
    <ConfirmDeleteButton
      label={`Delete ${name}`}
      title={`Delete “${name}”?`}
      description="This removes the program record. Logged workouts are not affected."
      onConfirm={() => deleteProgramAction({ id })}
    />
  );
}
