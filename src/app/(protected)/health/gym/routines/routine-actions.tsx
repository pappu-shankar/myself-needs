"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, ArchiveRestore, Copy, Trash2 } from "lucide-react";
import {
  archiveRoutineAction,
  deleteRoutineAction,
  duplicateRoutineAction,
  restoreRoutineAction,
} from "@/modules/health/actions/gym/routines";
import { useNotify } from "@/components/shell/notices";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useRunAction } from "@/lib/use-run-action";
import { callAction } from "@/lib/call-action";

interface RoutineActionsProps {
  id: number;
  name: string;
  archived: boolean;
  /** Where to go after deleting (the editor sends you back to the list). */
  afterDelete?: string;
}

/** Duplicate / archive-restore / delete for one routine. */
export function RoutineActions({ id, name, archived, afterDelete }: RoutineActionsProps) {
  const router = useRouter();
  const { pending, error, run } = useRunAction();
  const [confirming, setConfirming] = useState(false);
  const notify = useNotify();

  /** Archiving is reversible, so it happens at once and offers Undo. */
  function archive() {
    run(
      () => archiveRoutineAction({ id }),
      () =>
        notify({
          message: `Archived ${name}`,
          undo: async () => {
            const result = await callAction(() => restoreRoutineAction({ id }));
            if (!result.ok) {
              notify({
                message: `Couldn't undo: ${result.error ?? "something went wrong."}`,
                tone: "error",
              });
            }
          },
        }),
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={pending}
          aria-label={`Duplicate ${name}`}
          onClick={() => run(() => duplicateRoutineAction({ id }))}
        >
          <Copy aria-hidden="true" /> Duplicate
        </Button>
        {archived ? (
          <Button
            variant="outline"
            size="sm"
            disabled={pending}
            aria-label={`Restore ${name}`}
            onClick={() => run(() => restoreRoutineAction({ id }))}
          >
            <ArchiveRestore aria-hidden="true" /> Restore
          </Button>
        ) : (
          <Button
            variant="outline"
            size="sm"
            disabled={pending}
            aria-label={`Archive ${name}`}
            onClick={archive}
          >
            <Archive aria-hidden="true" /> Archive
          </Button>
        )}
        <Button
          size="sm"
          variant="destructive"
          disabled={pending}
          aria-label={`Delete ${name}`}
          onClick={() => setConfirming(true)}
        >
          <Trash2 aria-hidden="true" /> Delete
        </Button>
      </div>
      {error && !confirming && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete “{name}”?</DialogTitle>
            <DialogDescription>
              This removes the routine and its exercises. Workouts you already logged keep their own
              copy. Archive it instead to hide it without losing anything.
            </DialogDescription>
          </DialogHeader>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() =>
                run(
                  () => deleteRoutineAction({ id }),
                  () => {
                    setConfirming(false);
                    if (afterDelete) router.push(afterDelete);
                  },
                )
              }
            >
              {pending ? "Deleting…" : "Delete routine"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
