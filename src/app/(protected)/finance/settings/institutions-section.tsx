"use client";

import { useActionState, useState } from "react";
import { MoreHorizontalIcon, PencilIcon, Trash2Icon } from "lucide-react";
import {
  addInstitutionAction,
  editInstitutionAction,
  deleteInstitutionAction,
} from "@/modules/finance/actions/domain/institutions";
import type { ActionState } from "@/modules/core/action/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField, FormFieldAction } from "@/components/ui/form-field";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useActionSuccess } from "@/lib/use-action-success";

const KINDS = [
  { value: "bank", label: "Bank" },
  { value: "broker", label: "Broker" },
  { value: "amc", label: "AMC" },
  { value: "insurer", label: "Insurer" },
  { value: "custodian", label: "Custodian" },
  { value: "other", label: "Other" },
] as const;

interface InstitutionRow {
  id: number;
  name: string;
  kind: string;
  country: string | null;
  notes: string | null;
}

function InstitutionForm({
  onSuccess,
  institution,
}: {
  onSuccess?: () => void;
  institution?: InstitutionRow;
}) {
  const isEdit = !!institution;
  const action = isEdit ? editInstitutionAction : addInstitutionAction;
  const [state, formAction, isPending] = useActionState(action, {} as ActionState);
  useActionSuccess(state, () => onSuccess?.());

  return (
    <form action={formAction} className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
      {isEdit && <input type="hidden" name="id" value={institution.id} />}
      <FormField label="Name" htmlFor="instName">
        <Input id="instName" name="name" required defaultValue={institution?.name} />
      </FormField>
      <FormField label="Type" htmlFor="instKind">
        <select
          id="instKind"
          name="kind"
          defaultValue={institution?.kind ?? "bank"}
          className="h-8 rounded-md border border-input bg-background px-3 text-sm"
        >
          {KINDS.map((k) => (
            <option key={k.value} value={k.value}>
              {k.label}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label="Country" htmlFor="instCountry">
        <Input id="instCountry" name="country" defaultValue={institution?.country ?? ""} />
      </FormField>
      <FormFieldAction label={isEdit ? "Save" : "Add"}>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : isEdit ? "Save" : "Add institution"}
        </Button>
      </FormFieldAction>
      {state.error && (
        <p role="alert" className="text-sm text-destructive sm:col-span-2">
          {state.error}
        </p>
      )}
    </form>
  );
}

function InstitutionRowActions({ institution }: { institution: InstitutionRow }) {
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function submitAction(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    action: (prev: any, fd: FormData) => Promise<any>,
    data: Record<string, string>,
  ) {
    const fd = new FormData();
    for (const [k, v] of Object.entries(data)) fd.append(k, v);
    const result = await action({}, fd);
    if (result && typeof result === "object" && "error" in result && result.error) {
      throw new Error(result.error as string);
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" />}>
          <MoreHorizontalIcon className="size-4" />
          <span className="sr-only">Actions</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setEditOpen(true)}>
            <PencilIcon className="size-4" /> Edit
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => setConfirmDelete(true)}>
            <Trash2Icon className="size-4" /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit institution</DialogTitle>
            <DialogDescription>Update institution details.</DialogDescription>
          </DialogHeader>
          <InstitutionForm institution={institution} onSuccess={() => setEditOpen(false)} />
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete institution"
        description={`Permanently delete "${institution.name}"? Accounts and holdings linked to it will need to be reassigned.`}
        confirmLabel="Delete"
        onConfirm={() => submitAction(deleteInstitutionAction, { id: String(institution.id) })}
      />
    </>
  );
}

export function InstitutionsSection({ institutions }: { institutions: InstitutionRow[] }) {
  const [addOpen, setAddOpen] = useState(false);

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-medium">Institutions</h2>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger render={<Button size="sm" />}>Add institution</DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Add institution</DialogTitle>
              <DialogDescription>
                Banks, brokers, AMCs, and other institutions where you hold accounts.
              </DialogDescription>
            </DialogHeader>
            <InstitutionForm onSuccess={() => setAddOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>
      {institutions.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No institutions yet. Add your banks and brokers so accounts can be grouped by institution.
        </p>
      ) : (
        <div className="divide-y rounded-xl bg-card ring-1 ring-foreground/10">
          {institutions.map((inst) => (
            <div key={inst.id} className="flex items-center gap-3 px-4 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{inst.name}</p>
                <p className="text-xs text-muted-foreground capitalize">{inst.kind}</p>
              </div>
              {inst.country && (
                <span className="text-xs text-muted-foreground">{inst.country}</span>
              )}
              <InstitutionRowActions institution={inst} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
