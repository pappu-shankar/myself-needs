"use client";

import Link from "next/link";
import { AddRecordDialog } from "@/components/patterns/add-record-dialog";
import { TransactionForm } from "./transaction-form";

interface AddTransactionDialogProps {
  accounts: { id: number; name: string }[];
  categories: { id: number; name: string; type: string }[];
}

export function AddTransactionDialog({ accounts, categories }: AddTransactionDialogProps) {
  if (accounts.length === 0) {
    return (
      <Link
        href="/finance/accounts"
        className="text-sm text-primary underline-offset-4 hover:underline"
      >
        Add an account first →
      </Link>
    );
  }

  return (
    <AddRecordDialog
      label="Add transaction"
      quickAddKind="transaction"
      title="Add transaction"
      description="Income, expenses, and transfers across your accounts."
    >
      {(close) => <TransactionForm accounts={accounts} categories={categories} onSuccess={close} />}
    </AddRecordDialog>
  );
}
