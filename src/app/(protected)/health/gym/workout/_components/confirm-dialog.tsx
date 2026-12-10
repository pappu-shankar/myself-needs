"use client";

import { ConfirmDialog as BaseConfirmDialog } from "@/components/ui/confirm-dialog";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** Resolve with an error message to keep the dialog open, or null. */
  onConfirm: () => Promise<string | null>;
}

/**
 * "Are you sure?" for the destructive actions (discard, delete, remove): the
 * shared dialog with the "message or null" result these callers return.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <BaseConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      confirmLabel={confirmLabel}
      cancelLabel={cancelLabel}
      onConfirm={async () => {
        let message: string | null;
        try {
          message = await onConfirm();
        } catch {
          message = "Couldn't reach the app. Check the connection and try again.";
        }
        if (message) throw new Error(message);
      }}
    />
  );
}
