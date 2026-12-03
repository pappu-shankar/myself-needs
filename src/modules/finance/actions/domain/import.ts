"use server";

import { z } from "zod";
import { defineAction } from "@/modules/core/action/define-action";
import { zId, zIsoDate } from "@/lib/validation";
import {
  createImportBatch,
  commitImportBatch,
  findDuplicateRows,
} from "../../service/domain/import";
import { suggestCategories } from "../../service/domain/categorize";
import { getColumnMapping, upsertColumnMapping } from "../../db/queries/domain/import";

// ---------------------------------------------------------------------------
// 1. Create import batch
// ---------------------------------------------------------------------------

export const createImportBatchAction = defineAction(
  z.object({
    accountId: zId,
    fileName: z.string().max(500),
    fileType: z.literal("csv"),
    institutionId: zId.optional(),
    periodStart: zIsoDate.optional(),
    periodEnd: zIsoDate.optional(),
    parserUsed: z.string().max(100).optional(),
    totalRows: z.number().int().min(0),
  }),
  (input) =>
    createImportBatch({
      ...input,
      institutionId: input.institutionId ?? null,
      periodStart: input.periodStart ?? null,
      periodEnd: input.periodEnd ?? null,
      parserUsed: input.parserUsed ?? null,
    }),
  { name: "finance:create-import-batch" },
);

const zStatementRow = z.object({
  date: zIsoDate,
  description: z.string().max(1000),
  signedAmountMinor: z.number().int(),
  externalRef: z.string().max(500).nullable(),
  occurrenceIndex: z.number().int().min(0),
});

export const findDuplicateRowsAction = defineAction(
  z.object({ accountId: zId, rows: z.array(zStatementRow).max(500) }),
  ({ accountId, rows }) => findDuplicateRows(accountId, rows),
  { name: "finance:find-duplicate-rows", readOnly: true },
);

// ---------------------------------------------------------------------------
// 2. Commit a chunk of candidates (chunked, idempotent)
// ---------------------------------------------------------------------------

export const commitImportChunkAction = defineAction(
  z.object({
    importBatchId: zId,
    accountId: zId,
    candidates: z
      .array(
        zStatementRow.extend({
          // Transfers need a counterpart account, which the review screen cannot pick yet.
          type: z.enum(["income", "expense"]),
          categoryId: zId.nullable(),
        }),
      )
      .max(200),
  }),
  (input) =>
    commitImportBatch({
      ...input,
      candidates: input.candidates.map((candidate) => ({
        ...candidate,
        toAccountId: null,
        toAmountMinor: null,
      })),
    }),
  { name: "finance:commit-import-chunk" },
);

// ---------------------------------------------------------------------------
// 3. Get category suggestions for a batch of descriptions
// ---------------------------------------------------------------------------

export const suggestCategoriesAction = defineAction(
  z.object({
    items: z
      .array(
        z.object({
          normalizedDescription: z.string().max(1000),
          sign: z.enum(["debit", "credit"]),
        }),
      )
      .max(500),
  }),
  ({ items }) => {
    const suggestions = suggestCategories(items);
    return Object.fromEntries(suggestions);
  },
  { name: "finance:suggest-categories", readOnly: true },
);

// ---------------------------------------------------------------------------
// 4. Save column mapping for future use
// ---------------------------------------------------------------------------

export const saveColumnMappingAction = defineAction(
  z.object({
    headerSignature: z.string().max(500),
    mapping: z.string().max(5000),
    dateFormat: z.string().max(50).nullable(),
    institutionId: zId.nullable(),
    label: z.string().max(200).nullable(),
  }),
  (input) =>
    upsertColumnMapping(
      input.headerSignature,
      input.mapping,
      input.dateFormat,
      input.institutionId,
      input.label,
    ),
  { name: "finance:save-column-mapping" },
);

// ---------------------------------------------------------------------------
// 5. Get saved column mapping
// ---------------------------------------------------------------------------

export const getColumnMappingAction = defineAction(
  z.object({ headerSignature: z.string().max(500) }),
  ({ headerSignature }) => getColumnMapping(headerSignature) ?? null,
  { name: "finance:get-column-mapping", readOnly: true },
);
