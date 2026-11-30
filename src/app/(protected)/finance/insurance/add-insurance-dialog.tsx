"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { InsuranceForm, type InsurancePolicyFormData } from "./insurance-form";

interface AddInsuranceDialogProps {
  recurringRules: { id: number; note: string | null }[];
}

export function AddInsuranceDialog({ recurringRules }: AddInsuranceDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>Add insurance policy</DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add insurance policy</DialogTitle>
          <DialogDescription>Life, health, term, and vehicle insurance policies.</DialogDescription>
        </DialogHeader>
        <InsuranceForm recurringRules={recurringRules} onSuccess={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

export function EditInsurancePolicyDialog({
  policy,
  recurringRules,
  children,
}: {
  policy: InsurancePolicyFormData;
  recurringRules: { id: number; note: string | null }[];
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<span className="cursor-pointer" role="button" tabIndex={0} />}>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit insurance policy</DialogTitle>
          <DialogDescription>Update policy details.</DialogDescription>
        </DialogHeader>
        <InsuranceForm
          policy={policy}
          recurringRules={recurringRules}
          onSuccess={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
