"use client";

import { useState } from "react";
import {
  MoreHorizontalIcon,
  PencilIcon,
  ArchiveIcon,
  ArchiveRestoreIcon,
  Trash2Icon,
} from "lucide-react";
import {
  archiveCategoryAction,
  unarchiveCategoryAction,
  deleteCategoryAction,
} from "@/modules/finance/actions/domain/categories";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EditCategoryDialog } from "./add-category-dialog";
import type { CategoryFormData } from "./category-form";

interface CategoryRowActionsProps {
  category: CategoryFormData & { archivedAt: string | null };
}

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

export function CategoryRowActions({ category }: CategoryRowActionsProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const isArchived = !!category.archivedAt;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" />}>
          <MoreHorizontalIcon className="size-4" />
          <span className="sr-only">Actions</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <EditCategoryDialog category={category}>
            <DropdownMenuItem>
              <PencilIcon className="size-4" />
              Edit
            </DropdownMenuItem>
          </EditCategoryDialog>
          <DropdownMenuItem onClick={() => setConfirmArchive(true)}>
            {isArchived ? (
              <>
                <ArchiveRestoreIcon className="size-4" /> Unarchive
              </>
            ) : (
              <>
                <ArchiveIcon className="size-4" /> Archive
              </>
            )}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => setConfirmDelete(true)}>
            <Trash2Icon className="size-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete category"
        description={`Permanently delete "${category.name}"? This cannot be undone, and is only possible while nothing refers to it. Otherwise, archive it.`}
        confirmLabel="Delete"
        onConfirm={() => submitAction(deleteCategoryAction, { id: String(category.id) })}
      />

      <ConfirmDialog
        open={confirmArchive}
        onOpenChange={setConfirmArchive}
        title={isArchived ? "Unarchive category" : "Archive category"}
        description={
          isArchived
            ? `Restore "${category.name}" to the active list?`
            : `Archive "${category.name}"? It will be hidden from pickers but transactions filed under it stay intact.`
        }
        confirmLabel={isArchived ? "Unarchive" : "Archive"}
        variant="default"
        onConfirm={() =>
          submitAction(isArchived ? unarchiveCategoryAction : archiveCategoryAction, {
            id: String(category.id),
          })
        }
      />
    </>
  );
}
