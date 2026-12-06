"use client";

import {
  archiveAccountAction,
  deleteAccountAction,
  unarchiveAccountAction,
} from "@/modules/finance/actions/domain/accounts";
import { AddRecordDialog } from "@/components/patterns/add-record-dialog";
import { RecordActions } from "@/components/patterns/record-actions";
import { AccountForm, type AccountFormData } from "./account-form";

export function AddAccount() {
  return (
    <AddRecordDialog
      label="Add account"
      title="Add account"
      description="Bank accounts, cards, loans, and other balances."
    >
      {(close) => <AccountForm onSuccess={close} />}
    </AddRecordDialog>
  );
}

export function AccountActions({
  account,
}: {
  account: AccountFormData & { archivedAt: string | null };
}) {
  return (
    <RecordActions
      id={account.id}
      name={account.name}
      noun="account"
      archived={Boolean(account.archivedAt)}
      editForm={(close) => <AccountForm account={account} onSuccess={close} />}
      archiveAction={archiveAccountAction}
      unarchiveAction={unarchiveAccountAction}
      deleteAction={deleteAccountAction}
      archiveHint={`Archive "${account.name}"? It will be hidden from pickers but its balance stays in your net worth.`}
    />
  );
}
