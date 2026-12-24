import { z } from "zod";
import {
  zCheckbox,
  zId,
  zIsoDate,
  zOptionalText,
  zPercent,
  zPositiveAmountAnyCurrency,
  zPositiveNumber,
  zText,
} from "@/lib/validation";
import { INVESTMENT_TYPES, CASH_FLOW_TYPES, ACCRUAL_TYPES } from "../types";
import { CURRENCIES } from "../db/schema/currency";

const holdingFields = z.object({
  type: z.enum(INVESTMENT_TYPES, { error: "Pick a holding type" }),
  name: zText("Name"),
  accountId: zId.optional(),
  interestRate: zPercent.optional(),
  maturityDate: zIsoDate.optional(),
  schemeTemplateId: zId.optional(),
  isin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}[A-Z0-9]{9}[0-9]$/, "Enter a valid 12-character ISIN, e.g. INE154A01025")
    .optional(),
  externalCode: z
    .string()
    .trim()
    .regex(/^\d{1,10}$/, "AMFI scheme codes are numbers, e.g. 119551")
    .optional(),
  notes: zOptionalText(),
  currency: z.enum(CURRENCIES).optional(),
  is80cEligible: zCheckbox,
  linkedGoalId: zId.optional(),
});

const requireRate = (h: { type: (typeof INVESTMENT_TYPES)[number]; interestRate?: number }) =>
  !ACCRUAL_TYPES.has(h.type) || h.interestRate !== undefined;
const requireRateIssue = { message: "Enter the interest rate", path: ["interestRate"] };

export const holdingSchema = holdingFields.refine(requireRate, requireRateIssue);
export const editHoldingSchema = holdingFields
  .extend({ id: zId })
  .refine(requireRate, requireRateIssue);
export const deleteHoldingSchema = z.object({ id: zId });

const cashFlowFields = {
  holdingId: zId,
  date: zIsoDate,
  amount: zPositiveAmountAnyCurrency,
  flowType: z.enum(CASH_FLOW_TYPES, { error: "Pick a flow type" }),
  units: zPositiveNumber.optional(),
};

export const cashFlowSchema = z.object(cashFlowFields);
export const voidCashFlowSchema = z.object({ id: zId, reason: zText("A reason") });
export const correctCashFlowSchema = z.object({
  ...cashFlowFields,
  id: zId,
  reason: zText("A reason"),
});

export const addValuationSchema = z.object({
  holdingId: zId,
  date: zIsoDate,
  pricePerUnit: zPositiveNumber,
});

export const refreshNavSchema = z.object({ holdingId: zId });

export const importBrokerHoldingsSchema = z.object({
  accountId: zId,
  fileName: z.string().trim().min(1).max(500),
  holdings: z
    .array(
      z.object({
        isin: z.string().regex(/^[A-Z]{2}[A-Z0-9]{9}[0-9]$/),
        name: z.string().trim().min(1).max(500),
        units: z.number().finite().positive().max(1_000_000_000),
        price: z.number().finite().positive().max(1_000_000_000).nullable(),
        date: zIsoDate,
        reportedValue: z.number().finite().nonnegative().max(1_000_000_000_000).nullable(),
      }),
    )
    .min(1)
    .max(2_000),
});
