"use client";

import * as React from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { XIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  MODAL_CLOSE_CLASSES,
  MODAL_DESCRIPTION_CLASSES,
  MODAL_TITLE_CLASSES,
  SCRIM_CLASSES,
  SHEET_CLASSES,
} from "@/components/ui/overlay-classes";

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;

const SIDES = {
  right:
    "inset-y-0 right-0 w-4/5 max-w-md border-l data-closed:slide-out-to-right data-open:slide-in-from-right",
  left: "inset-y-0 left-0 w-4/5 max-w-xs border-r data-closed:slide-out-to-left data-open:slide-in-from-left",
  bottom:
    "inset-x-0 bottom-0 max-h-[calc(100dvh-3rem)] rounded-t-2xl border-t pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-[calc(1.5rem+env(safe-area-inset-bottom))] data-closed:slide-out-to-bottom data-open:slide-in-from-bottom",
} as const;

/** A panel from an edge: detail and edit views on desktop, drawers on phones. */
export function SheetContent({
  side = "right",
  title,
  description,
  className,
  children,
  ...props
}: Omit<DialogPrimitive.Popup.Props, "title"> & {
  side?: keyof typeof SIDES;
  title: React.ReactNode;
  description?: React.ReactNode;
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop className={SCRIM_CLASSES} />
      <DialogPrimitive.Popup
        data-slot="sheet-content"
        className={cn(SHEET_CLASSES, SIDES[side], className)}
        {...props}
      >
        <div className="flex flex-col gap-1.5">
          <DialogPrimitive.Title className={MODAL_TITLE_CLASSES}>{title}</DialogPrimitive.Title>
          {description && (
            <DialogPrimitive.Description className={MODAL_DESCRIPTION_CLASSES}>
              {description}
            </DialogPrimitive.Description>
          )}
        </div>
        {children}
        <DialogPrimitive.Close
          render={<Button variant="ghost" size="icon-sm" className={MODAL_CLOSE_CLASSES} />}
        >
          <XIcon />
          <span className="sr-only">Close</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Popup>
    </DialogPrimitive.Portal>
  );
}
