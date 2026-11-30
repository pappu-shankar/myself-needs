"use client";

import { useActionState, useState } from "react";
import {
  addHoldingAction,
  editHoldingAction,
  type AddHoldingState,
} from "@/modules/finance/actions/domain/investments";
import {
  INVESTMENT_TYPES,
  UNIT_PRICED_TYPES,
  ACCRUAL_TYPES,
  type InvestmentType,
} from "@/modules/finance/contracts";
import { useActionSuccess } from "@/lib/use-action-success";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField, FormFieldAction } from "@/components/ui/form-field";

const initialState: AddHoldingState = {};

const TYPE_LABELS: Record<InvestmentType, string> = {
  equity: "Equity",
  intl_equity: "International equity",
  mutual_fund_domestic: "Mutual fund (domestic)",
  mutual_fund_intl: "Mutual fund (international)",
  bond: "Bond",
  gold: "Gold",
  fd: "Fixed deposit",
  rd: "Recurring deposit",
  chit_fund: "Chit fund",
  govt_scheme: "Government scheme",
  other_asset: "Other (jewellery, silver, etc.)",
};

export interface HoldingFormData {
  id: number;
  type: InvestmentType;
  name: string;
  accountId: number | null;
  /** Percent (rateBps / 100), not basis points. */
  interestRate?: number;
  maturityDate?: string | null;
  schemeTemplateId?: number | null;
  isin?: string | null;
  externalCode?: string | null;
  notes?: string | null;
  is80cEligible: boolean;
  linkedGoalId?: number | null;
}

interface HoldingFormProps {
  accounts: { id: number; name: string }[];
  schemeTemplates: { id: number; name: string }[];
  goals: { id: number; name: string }[];
  initialValues?: HoldingFormData;
  holdingId?: number;
  onSuccess?: () => void;
}

export function HoldingForm({
  accounts,
  schemeTemplates,
  goals,
  initialValues,
  holdingId,
  onSuccess,
}: HoldingFormProps) {
  const isEdit = holdingId !== undefined;
  const [state, formAction, isPending] = useActionState(
    isEdit ? editHoldingAction : addHoldingAction,
    initialState,
  );
  const [type, setType] = useState<InvestmentType>(initialValues?.type ?? "mutual_fund_domestic");

  useActionSuccess(state, () => onSuccess?.());
  const fieldError = (name: string) => state.fieldErrors?.[name]?.[0];

  const isUnitPriced = UNIT_PRICED_TYPES.has(type);
  const isAccrual = ACCRUAL_TYPES.has(type);
  const isGovtScheme = type === "govt_scheme";
  const isDomesticMf = type === "mutual_fund_domestic";

  return (
    <form action={formAction} className="grid grid-cols-1 items-start gap-4 sm:grid-cols-4">
      {isEdit && <input type="hidden" name="id" value={holdingId} />}
      <FormField label="Type" htmlFor="holdingType">
        <select
          name="type"
          value={type}
          onChange={(e) => setType(e.target.value as InvestmentType)}
          className="h-8 rounded-md border border-input bg-background px-3 text-sm"
        >
          {INVESTMENT_TYPES.map((t) => (
            <option key={t} value={t}>
              {TYPE_LABELS[t]}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label="Name" htmlFor="holdingName" required error={fieldError("name")}>
        <Input
          type="text"
          name="name"
          id="holdingName"
          required
          defaultValue={initialValues?.name}
        />
      </FormField>
      <FormField label="Account" htmlFor="holdingAccountId">
        <select
          name="accountId"
          defaultValue={initialValues?.accountId ?? ""}
          className="h-8 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="">Standalone (no account)</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </FormField>

      {isUnitPriced && (
        <>
          <FormField
            label="ISIN"
            htmlFor="holdingIsin"
            hint="Matches this instrument across platforms"
            error={fieldError("isin")}
          >
            <Input
              type="text"
              name="isin"
              id="holdingIsin"
              placeholder="e.g. INE154A01025"
              className="uppercase"
              maxLength={12}
              defaultValue={initialValues?.isin ?? ""}
            />
          </FormField>
          <p className="text-sm text-muted-foreground sm:col-span-4">
            Units come from your buys and sells: after adding the holding, record each purchase as a
            contribution with its units.
          </p>
        </>
      )}

      {isAccrual && (
        <>
          <FormField
            label="Interest rate %"
            htmlFor="interestRate"
            required
            error={fieldError("interestRate")}
          >
            <Input
              type="number"
              step="any"
              name="interestRate"
              id="interestRate"
              required
              className="tabular-nums"
              defaultValue={initialValues?.interestRate}
            />
          </FormField>
          <FormField
            label="Maturity date"
            htmlFor="maturityDate"
            hint="Interest stops accruing here"
            error={fieldError("maturityDate")}
          >
            <Input
              type="date"
              name="maturityDate"
              id="maturityDate"
              defaultValue={initialValues?.maturityDate ?? ""}
            />
          </FormField>
        </>
      )}

      {isGovtScheme && (
        <FormField label="Scheme template" htmlFor="schemeTemplateId">
          <select
            name="schemeTemplateId"
            defaultValue={initialValues?.schemeTemplateId ?? ""}
            className="h-8 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="">None / custom</option>
            {schemeTemplates.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </FormField>
      )}

      {isDomesticMf && (
        <FormField
          label="AMFI scheme code"
          htmlFor="externalCode"
          hint="Enables the Refresh NAV button"
          error={fieldError("externalCode")}
        >
          <Input
            type="text"
            inputMode="numeric"
            name="externalCode"
            id="externalCode"
            defaultValue={initialValues?.externalCode ?? ""}
          />
        </FormField>
      )}

      <FormField label="Notes" htmlFor="holdingNotes" hint="Optional">
        <Input
          type="text"
          name="notes"
          id="holdingNotes"
          defaultValue={initialValues?.notes ?? ""}
        />
      </FormField>

      <FormFieldAction label="80C eligible">
        <div className="flex h-8 items-center gap-2">
          <input
            type="checkbox"
            name="is80cEligible"
            id="holdingIs80cEligible"
            className="size-4"
            defaultChecked={initialValues?.is80cEligible}
          />
          <label htmlFor="holdingIs80cEligible" className="text-sm font-medium">
            80C eligible
          </label>
        </div>
      </FormFieldAction>

      {goals.length > 0 && (
        <FormField label="Linked goal" htmlFor="holdingLinkedGoalId">
          <select
            name="linkedGoalId"
            defaultValue={initialValues?.linkedGoalId ?? ""}
            className="h-8 rounded-md border border-input bg-background px-3 text-sm"
          >
            <option value="">Not linked</option>
            {goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </FormField>
      )}

      <FormFieldAction label={isEdit ? "Save" : "Add holding"}>
        <Button type="submit" disabled={isPending}>
          {isPending ? (isEdit ? "Saving…" : "Adding…") : isEdit ? "Save" : "Add holding"}
        </Button>
      </FormFieldAction>

      {state.error && !state.fieldErrors && (
        <p role="alert" className="text-sm text-destructive sm:col-span-4">
          {state.error}
        </p>
      )}
    </form>
  );
}
