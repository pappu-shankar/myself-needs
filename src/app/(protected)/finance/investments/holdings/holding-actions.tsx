"use client";

import { deleteHoldingAction } from "@/modules/finance/actions/domain/investments";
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
 * A holding has a ledger of cash flows and valuations behind it, so it can only
 * be deleted (there is no archive, hence no undo).
 */
export function HoldingActions({
  holding,
  ...options
}: Options & { holding: HoldingFormData & { name: string } }) {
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
      deleteAction={deleteHoldingAction}
    />
  );
}
