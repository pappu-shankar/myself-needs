"use client";

import * as React from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { XIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;

const SIDES = {
  right:
    "inset-y-0 right-0 w-4/5 max-w-md border-l data-closed:slide-out-to-right data-open:slide-in-from-right",
  left: "inset-y-0 left-0 w-4/5 max-w-xs border-r data-closed:slide-out-to-left data-open:slide-in-from-left",
  bottom:
    "inset-x-0 bottom-0 max-h-[calc(100dvh-3rem)] rounded-t-2xl border-t pb-safe data-closed:slide-out-to-bottom data-open:slide-in-from-bottom",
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
      <DialogPrimitive.Backdrop className="fixed inset-0 z-overlay bg-scrim supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:duration-200 data-open:ease-enter data-open:fade-in-0 data-closed:animate-out data-closed:duration-150 data-closed:ease-exit data-closed:fade-out-0" />
      <DialogPrimitive.Popup
        data-slot="sheet-content"
        className={cn(
          "fixed z-modal flex flex-col gap-4 overflow-y-auto bg-popover p-4 text-sm text-popover-foreground shadow-lg outline-none data-open:animate-in data-open:duration-300 data-open:ease-enter data-closed:animate-out data-closed:duration-200 data-closed:ease-exit",
          SIDES[side],
          className,
        )}
        {...props}
      >
        <div className="flex flex-col gap-1 pr-10">
          <DialogPrimitive.Title className="font-heading text-lg font-semibold">
            {title}
          </DialogPrimitive.Title>
          {description && (
            <DialogPrimitive.Description className="text-muted-foreground">
              {description}
            </DialogPrimitive.Description>
          )}
        </div>
        {children}
        <DialogPrimitive.Close
          render={<Button variant="ghost" size="icon" className="absolute top-3 right-3" />}
        >
          <XIcon />
          <span className="sr-only">Close</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Popup>
    </DialogPrimitive.Portal>
  );
}
