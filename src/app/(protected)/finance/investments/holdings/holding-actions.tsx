"use client";

import {
  archiveHoldingAction,
  deleteHoldingAction,
  unarchiveHoldingAction,
} from "@/modules/finance/actions/domain/investments";
import { AddRecordDialog } from "@/components/patterns/add-record-dialog";
import { RecordActions } from "@/components/patterns/record-actions";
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
 * A holding has a ledger of cash flows and valuations behind it, so it is
 * archived (with Undo); deleting is refused once the ledger has entries.
 */
export function HoldingActions({
  holding,
  ...options
}: Options & { holding: HoldingFormData & { name: string; archivedAt: string | null } }) {
  return (
    <RecordActions
      id={holding.id}
      name={holding.name}
      noun="holding"
      editForm={(close) => (
        <HoldingForm
          {...options}
          initialValues={holding}
          holdingId={holding.id}
          onSuccess={close}
        />
      )}
      archived={Boolean(holding.archivedAt)}
      archiveAction={archiveHoldingAction}
      unarchiveAction={unarchiveHoldingAction}
      deleteAction={deleteHoldingAction}
    />
  );
}
