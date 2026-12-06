"use client";

import { useState } from "react";
import { MoreHorizontalIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { deleteHoldingAction } from "@/modules/finance/actions/domain/investments";
import { AddRecordDialog } from "@/components/patterns/add-record-dialog";
import { runRecordAction } from "@/components/patterns/record-actions";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { HoldingForm, type HoldingFormData } from "./holding-form";

interface Options {
  accounts: { id: number; name: string }[];
  schemeTemplates: { id: number; name: string }[];
  goals: { id: number; name: string }[];
}

export function AddHolding(options: Options) {
  return (
    <AddRecordDialog
      label="Add holding"
      title="Add holding"
      description="Equity, mutual funds, bonds, gold, FD/RD, chit funds, government schemes, and more."
    >
      {(close) => <HoldingForm {...options} onSuccess={close} />}
    </AddRecordDialog>
  );
}

/**
 * A holding has a ledger of cash flows and valuations behind it, so the service
 * decides whether it can be deleted; there is no archive for holdings yet, which
 * is why this is not `RecordActions`.
 */
export function HoldingActions({
  holding,
  ...options
}: Options & { holding: HoldingFormData & { name: string } }) {
  const [open, setOpen] = useState<"edit" | "delete" | null>(null);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" />}>
          <MoreHorizontalIcon />
          <span className="sr-only">Actions for {holding.name}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setOpen("edit")}>
            <PencilIcon />
            Edit
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => setOpen("delete")}>
            <Trash2Icon />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={open === "edit"} onOpenChange={(next) => setOpen(next ? "edit" : null)}>
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle>Edit holding</DialogTitle>
          </DialogHeader>
          <HoldingForm
            {...options}
            initialValues={holding}
            holdingId={holding.id}
            onSuccess={() => setOpen(null)}
          />
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={open === "delete"}
        onOpenChange={(next) => setOpen(next ? "delete" : null)}
        title="Delete holding"
        description={`Permanently delete "${holding.name}" and all its cash flows and valuations? This cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={() => runRecordAction(deleteHoldingAction, holding.id)}
      />
    </>
  );
}
