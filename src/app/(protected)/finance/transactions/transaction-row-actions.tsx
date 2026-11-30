"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { BanIcon, MoreHorizontalIcon, PencilIcon } from "lucide-react";
import {
  correctTransactionAction,
  voidTransactionAction,
} from "@/modules/finance/actions/domain/transactions";
import type { TransactionRow } from "@/modules/finance";
import { TRANSACTION_TYPES, type TransactionType } from "@/modules/finance/contracts";
import { toMajor } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface TransactionRowActionsProps {
  transaction: TransactionRow;
  accounts: { id: number; name: string }[];
  categories: { id: number; name: string; type: string }[];
}

const selectClass = "border-input bg-background h-8 rounded-md border px-3 text-sm";

/** Calls `onDone` once when a pending submit finishes without an error. */
function useOnSuccess(isPending: boolean, error: string | undefined, onDone: () => void) {
  const wasPending = useRef(false);
  useEffect(() => {
    if (wasPending.current && !isPending && !error) onDone();
    wasPending.current = isPending;
  }, [isPending, error, onDone]);
}

function VoidDialog({
  transaction,
  open,
  onOpenChange,
}: {
  transaction: TransactionRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false}>
        {open && <VoidForm transaction={transaction} onClose={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function VoidForm({ transaction, onClose }: { transaction: TransactionRow; onClose: () => void }) {
  const [state, formAction, isPending] = useActionState(voidTransactionAction, {});
  useOnSuccess(isPending, state.error, onClose);

  return (
    <form action={formAction} className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Void transaction</DialogTitle>
        <DialogDescription>
          Reverses this transaction. It stays visible in the correction trail with your reason.
        </DialogDescription>
      </DialogHeader>
      <input type="hidden" name="id" value={transaction.id} />
      <FormField label="Reason" htmlFor={`void-reason-${transaction.id}`} required>
        <Input id={`void-reason-${transaction.id}`} name="reason" required autoFocus />
      </FormField>
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
          Cancel
        </Button>
        <Button type="submit" variant="destructive" disabled={isPending}>
          {isPending ? "Voiding…" : "Void"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function CorrectDialog({
  transaction,
  accounts,
  categories,
  open,
  onOpenChange,
}: TransactionRowActionsProps & { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        {open && (
          <CorrectForm
            transaction={transaction}
            accounts={accounts}
            categories={categories}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function CorrectForm({
  transaction: t,
  accounts,
  categories,
  onClose,
}: TransactionRowActionsProps & { onClose: () => void }) {
  const [state, formAction, isPending] = useActionState(correctTransactionAction, {});
  const [type, setType] = useState<TransactionType>(t.type);
  useOnSuccess(isPending, state.error, onClose);

  const id = `correct-${t.id}`;

  return (
    <form action={formAction} className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Correct transaction</DialogTitle>
        <DialogDescription>
          Reverses the original and records the corrected entry. Both stay in the correction trail.
        </DialogDescription>
      </DialogHeader>
      <input type="hidden" name="id" value={t.id} />

      <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-4">
        <FormField label="Type" htmlFor={`${id}-type`}>
          <select
            id={`${id}-type`}
            name="type"
            value={type}
            onChange={(e) => setType(e.target.value as TransactionType)}
            className={selectClass}
          >
            {TRANSACTION_TYPES.map((v) => (
              <option key={v} value={v}>
                {v[0].toUpperCase() + v.slice(1)}
              </option>
            ))}
          </select>
        </FormField>

        <FormField
          label={type === "transfer" ? "From account" : "Account"}
          htmlFor={`${id}-acc`}
          required
        >
          <select
            id={`${id}-acc`}
            name="accountId"
            required
            defaultValue={t.accountId}
            className={selectClass}
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </FormField>

        {type === "transfer" ? (
          <FormField label="To account" htmlFor={`${id}-to`} required>
            <select
              id={`${id}-to`}
              name="toAccountId"
              required
              defaultValue={t.toAccountId ?? undefined}
              className={selectClass}
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </FormField>
        ) : (
          <FormField label="Category" htmlFor={`${id}-cat`} required>
            <select
              id={`${id}-cat`}
              name="categoryId"
              required
              defaultValue={t.categoryId ?? undefined}
              className={selectClass}
            >
              {categories
                .filter((c) => c.type === type)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </FormField>
        )}

        <FormField label="Amount" htmlFor={`${id}-amount`} required>
          <Input
            id={`${id}-amount`}
            type="number"
            step="any"
            name="amount"
            required
            defaultValue={toMajor(t.amountMinor, t.currency)}
            className="tabular-nums"
          />
        </FormField>

        {type === "transfer" && (
          <FormField label="Received amount (if different currency)" htmlFor={`${id}-toamount`}>
            <Input
              id={`${id}-toamount`}
              type="number"
              step="any"
              name="toAmount"
              className="tabular-nums"
            />
          </FormField>
        )}

        <FormField label="Date" htmlFor={`${id}-date`} required>
          <Input id={`${id}-date`} type="date" name="date" required defaultValue={t.date} />
        </FormField>
        <FormField label="Note" htmlFor={`${id}-note`}>
          <Input id={`${id}-note`} type="text" name="note" defaultValue={t.note ?? ""} />
        </FormField>
        <FormField label="Reason for correction" htmlFor={`${id}-reason`} required>
          <Input id={`${id}-reason`} type="text" name="reason" required />
        </FormField>
      </div>

      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
          Cancel
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : "Save correction"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function TransactionRowActions({
  transaction,
  accounts,
  categories,
}: TransactionRowActionsProps) {
  const [voiding, setVoiding] = useState(false);
  const [correcting, setCorrecting] = useState(false);

  if (transaction.voidedAt !== null) return null;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" />}>
          <MoreHorizontalIcon className="size-4" />
          <span className="sr-only">Actions</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setCorrecting(true)}>
            <PencilIcon className="size-4" />
            Correct
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onClick={() => setVoiding(true)}>
            <BanIcon className="size-4" />
            Void
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <VoidDialog transaction={transaction} open={voiding} onOpenChange={setVoiding} />
      <CorrectDialog
        transaction={transaction}
        accounts={accounts}
        categories={categories}
        open={correcting}
        onOpenChange={setCorrecting}
      />
    </>
  );
}
