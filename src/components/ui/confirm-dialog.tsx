"use client";

import { useRef, useState, useTransition } from "react";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { FormNotice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  /** Wording for the safe choice, e.g. "Keep it" when the action discards something. */
  cancelLabel?: string;
  variant?: "destructive" | "default";
  onConfirm: () => void | Promise<void>;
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
        await onConfirm();
        onOpenChange(false);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong.");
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
        <AlertDialog.Backdrop className="fixed inset-0 z-overlay bg-scrim supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:duration-200 data-open:ease-enter data-open:fade-in-0 data-closed:animate-out data-closed:duration-150 data-closed:ease-exit data-closed:fade-out-0" />
        {/* Focus starts on Cancel, so Enter never destroys by accident. */}
        <AlertDialog.Popup
          initialFocus={cancelRef}
          className="fixed inset-x-0 bottom-0 z-modal flex max-h-[calc(100dvh-2rem)] flex-col gap-4 overflow-y-auto rounded-t-2xl border bg-popover p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-sm text-popover-foreground shadow-lg outline-none sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:w-[calc(100%-2rem)] sm:max-w-sm sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:pb-6 data-open:animate-in data-open:duration-200 data-open:ease-enter data-open:fade-in-0 data-closed:animate-out data-closed:duration-150 data-closed:ease-exit data-closed:fade-out-0"
        >
          <div className="flex flex-col gap-2">
            <AlertDialog.Title className="font-heading text-lg font-semibold">
              {title}
            </AlertDialog.Title>
            <AlertDialog.Description className="text-muted-foreground">
              {description}
            </AlertDialog.Description>
          </div>
          <FormNotice error={error} />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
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
