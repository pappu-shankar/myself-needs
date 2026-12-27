"use client";

import { useRef, useState, useTransition } from "react";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { FormNotice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  MODAL_CLASSES,
  MODAL_DESCRIPTION_CLASSES,
  MODAL_FOOTER_CLASSES,
  MODAL_TITLE_CLASSES,
  SCRIM_CLASSES,
} from "@/components/ui/overlay-classes";
import { cn } from "@/lib/utils";
import { isConnectionError, UNREACHABLE_MESSAGE } from "@/lib/call-action";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  /** Wording for the safe choice, e.g. "Keep it" when the action discards something. */
  cancelLabel?: string;
  variant?: "destructive" | "default";
  /** Throw, or resolve with `{ error }` (an action's result), to keep the
   * dialog open with that message. A dropped connection is caught here. */
  onConfirm: () => unknown;
}

function refusalOf(result: unknown): string | null {
  if (result && typeof result === "object" && "error" in result) {
    const { error } = result as { error?: unknown };
    if (typeof error === "string" && error) return error;
  }
  return null;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "destructive",
  onConfirm,
}: ConfirmDialogProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  function handleConfirm() {
    setError(null);
    startTransition(async () => {
      try {
        const refusal = refusalOf(await onConfirm());
        if (refusal) setError(refusal);
        else onOpenChange(false);
      } catch (e) {
        setError(
          isConnectionError(e)
            ? UNREACHABLE_MESSAGE
            : e instanceof Error
              ? e.message
              : "Something went wrong.",
        );
      }
    });
  }

  function handleOpenChange(next: boolean) {
    if (!next) setError(null);
    onOpenChange(next);
  }

  return (
    <AlertDialog.Root open={open} onOpenChange={handleOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className={SCRIM_CLASSES} />
        {/* Focus starts on Cancel, so Enter never destroys by accident. */}
        <AlertDialog.Popup initialFocus={cancelRef} className={cn(MODAL_CLASSES, "sm:max-w-sm")}>
          <div className="flex flex-col gap-1.5">
            <AlertDialog.Title className={cn(MODAL_TITLE_CLASSES, "pr-0")}>
              {title}
            </AlertDialog.Title>
            <AlertDialog.Description className={MODAL_DESCRIPTION_CLASSES}>
              {description}
            </AlertDialog.Description>
          </div>
          <FormNotice error={error} />
          <div className={MODAL_FOOTER_CLASSES}>
            <Button
              ref={cancelRef}
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isPending}
            >
              {cancelLabel}
            </Button>
            <Button variant={variant} onClick={handleConfirm} loading={isPending}>
              {confirmLabel}
            </Button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
