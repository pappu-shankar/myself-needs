import type { Metadata } from "next";
import { requireUser } from "@/modules/core/session/guard";
import { getCategories } from "@/modules/finance";
import type { SearchParams } from "@/lib/list-params";
import { listHref, parseListParams } from "@/lib/list-params";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ListPage } from "@/components/patterns/page-templates";
import { ListToolbar } from "@/components/patterns/list-toolbar";
import { NoMatches, NoRecords } from "@/components/patterns/list-empty";
import { AddCategory, CategoryActions } from "./category-row-actions";
import { filterCategories, SPEC } from "./list";

export const metadata: Metadata = {
  title: "Categories — Personal Life OS",
};

const PATH = "/finance/categories";

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireUser();
  const state = parseListParams(await searchParams, SPEC);
  const all = getCategories({ includeArchived: true });
  const shown = filterCategories(all, state);

  return (
    <ListPage
      title="Categories"
      description="Income and expense categories used to classify transactions."
      // The empty state offers the same button, so show it once.
      actions={all.length > 0 ? <AddCategory /> : undefined}
    >
      {all.length === 0 ? (
        <NoRecords
          title="No categories yet"
          description="Add your first category to get started."
          action={<AddCategory />}
        />
      ) : (
        <>
          <ListToolbar
            path={PATH}
            spec={SPEC}
            state={state}
            statusLabels={{ active: "Active", archived: "Archived", all: "All" }}
            sortLabels={{ name: "Name", newest: "Newest", type: "Type" }}
            searchLabel="Search categories"
          />
          {shown.length === 0 ? (
            <NoMatches
              clearHref={listHref(PATH, state, SPEC, { query: "", status: SPEC.statuses[0] })}
            />
          ) : (
            <Card className="py-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead className="hidden md:table-cell">Type</TableHead>
                    <TableHead className="w-14">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shown.map((category) => (
                    <TableRow key={category.id}>
                      <TableCell>
                        <span className="font-medium">{category.name}</span>
                        {category.archivedAt && (
                          <Badge variant="outline" className="ml-2">
                            Archived
                          </Badge>
                        )}
                        {/* On a phone the type column folds under the name. */}
                        <span className="block text-xs text-muted-foreground capitalize md:hidden">
                          {category.type}
                        </span>
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground capitalize md:table-cell">
                        {category.type}
                      </TableCell>
                      <TableCell className="text-right">
                        <CategoryActions
                          category={{
                            id: category.id,
                            name: category.name,
                            type: category.type,
                            archivedAt: category.archivedAt,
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
      )}
    </ListPage>
  );
}
