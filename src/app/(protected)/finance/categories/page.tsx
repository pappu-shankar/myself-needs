import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { getCategories } from "@/modules/finance";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { AddCategoryDialog } from "./add-category-dialog";
import { CategoryRowActions } from "./category-row-actions";

export const metadata: Metadata = {
  title: "Categories — Personal Life OS",
};

export default async function CategoriesPage() {
  await requireUser();
  const categories = getCategories({ includeArchived: true });

  return (
    <>
      <PageHeader
        title="Categories"
        description="Income and expense categories used to classify transactions."
      />

      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-lg font-medium">All categories</h2>
        <AddCategoryDialog />
      </div>

      {categories.length === 0 ? (
        <EmptyState
          title="No categories yet"
          description="Add your first category to get started."
        />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories.map((c) => (
                <TableRow key={c.id} className={c.archivedAt ? "opacity-50" : undefined}>
                  <TableCell>
                    {c.name}
                    {c.archivedAt && (
                      <span className="text-muted-foreground ml-2 text-xs">(archived)</span>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground capitalize">{c.type}</TableCell>
                  <TableCell>
                    <CategoryRowActions
                      category={{
                        id: c.id,
                        name: c.name,
                        type: c.type,
                        archivedAt: c.archivedAt,
                      }}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </>
  );
}
