"use server";

import { defineFormAction } from "@/modules/core/action/define-action";
import type { ActionState } from "@/modules/core/action/types";
import {
  createCategory,
  deleteCategoryById,
  editCategory,
  archiveCategoryById,
  unarchiveCategoryById,
} from "../../service/domain/categories";
import { categoryIdSchema, categorySchema, editCategorySchema } from "../../validation/categories";

export type AddCategoryState = ActionState;

export const addCategoryAction = defineFormAction(
  categorySchema,
  (input) => {
    createCategory({
      name: input.name,
      type: input.type,
      parentCategoryId: input.parentCategoryId ?? null,
    });
  },
  { name: "finance:add-category" },
);

/**
 * Edit / delete. There is no archive action: `finance_categories` has no
 * `archived_at` column, so a category history references can only be renamed,
 * not retired. Noted in the service.
 */
export const editCategoryAction = defineFormAction(
  editCategorySchema,
  (input) => {
    editCategory(input.id, {
      name: input.name,
      type: input.type,
      parentCategoryId:
        input.parentCategoryId === undefined
          ? undefined
          : input.parentCategoryId === "none"
            ? null
            : input.parentCategoryId,
    });
  },
  { name: "finance:edit-category" },
);

/** Refused by the service when transactions, budgets, recurring rules or
 * sub-categories reference it. */
export const deleteCategoryAction = defineFormAction(
  categoryIdSchema,
  (input) => {
    deleteCategoryById(input.id);
  },
  { name: "finance:delete-category" },
);

/** The answer to a refused delete: retire the category, keep the history. */
export const archiveCategoryAction = defineFormAction(
  categoryIdSchema,
  (input) => {
    archiveCategoryById(input.id);
  },
  { name: "finance:archive-category" },
);

export const unarchiveCategoryAction = defineFormAction(
  categoryIdSchema,
  (input) => {
    unarchiveCategoryById(input.id);
  },
  { name: "finance:unarchive-category" },
);
