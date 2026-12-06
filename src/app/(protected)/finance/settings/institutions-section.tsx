"use client";

import { useActionState, useState } from "react";
import { MoreHorizontalIcon, PencilIcon, Trash2Icon } from "lucide-react";
import {
  addInstitutionAction,
  editInstitutionAction,
  deleteInstitutionAction,
} from "@/modules/finance/actions/domain/institutions";
import type { ActionState } from "@/modules/core/action/types";
import { AddRecordDialog } from "@/components/patterns/add-record-dialog";
import { runRecordAction } from "@/components/patterns/record-actions";
import { FormNotice } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useActionSuccess } from "@/lib/use-action-success";
import { NativeSelect } from "@/components/ui/native-select";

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
        <NativeSelect id="instKind" name="kind" defaultValue={institution?.kind ?? "bank"}>
          {KINDS.map((k) => (
            <option key={k.value} value={k.value}>
              {k.label}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField label="Country" htmlFor="instCountry">
        <Input id="instCountry" name="country" defaultValue={institution?.country ?? ""} />
      </FormField>
      <FormNotice error={state.error} className="sm:col-span-2" />
      <Button
        type="submit"
        loading={isPending}
        className="self-end sm:col-span-2 sm:justify-self-end"
      >
        {isEdit ? "Save" : "Add institution"}
      </Button>
    </form>
  );
}

function InstitutionRowActions({ institution }: { institution: InstitutionRow }) {
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" />}>
          <MoreHorizontalIcon />
          <span className="sr-only">Actions for {institution.name}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setEditOpen(true)}>
            <PencilIcon /> Edit
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => setConfirmDelete(true)}>
            <Trash2Icon /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle>Edit institution</DialogTitle>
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
        onConfirm={() => runRecordAction(deleteInstitutionAction, institution.id)}
      />
    </>
  );
}

export function InstitutionsSection({ institutions }: { institutions: InstitutionRow[] }) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-medium">Institutions</h2>
        <AddRecordDialog
          label="Add institution"
          title="Add institution"
          description="Banks, brokers, AMCs, and other institutions where you hold accounts."
        >
          {(close) => <InstitutionForm onSuccess={close} />}
        </AddRecordDialog>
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
