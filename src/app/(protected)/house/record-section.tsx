"use client";

import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { NoRecords } from "@/components/patterns/list-empty";
import { cn } from "@/lib/utils";

export interface RecordColumn<T> {
  header: string;
  /** Plain text, so the phone layout can fold it under the first column. */
  value: (row: T) => string | number;
  align?: "right";
  muted?: boolean;
  capitalize?: boolean;
}

/**
 * A heading with its add button, then either a table of rows or an empty
 * state. On a phone the first column stays and every other column folds under
 * it (`hidden md:table-cell` plus an `md:hidden` copy), so nothing scrolls
 * sideways. `rowAction` is the row's edit button.
 */
export function RecordSection<T extends { id: number }>({
  heading,
  action,
  emptyTitle,
  emptyDescription,
  rows,
  columns,
  rowAction,
}: {
  /** An `<h2>` or a picker. */
  heading: ReactNode;
  action?: ReactNode;
  emptyTitle: string;
  emptyDescription: string;
  rows: T[];
  columns: RecordColumn<T>[];
  rowAction: (row: T) => ReactNode;
}) {
  const [first, ...rest] = columns;
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-4">
        {heading}
        {action}
      </div>
      {rows.length === 0 || !first ? (
        <NoRecords title={emptyTitle} description={emptyDescription} className="py-10" />
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{first.header}</TableHead>
                {rest.map((c) => (
                  <TableHead
                    key={c.header}
                    className={cn("hidden md:table-cell", c.align === "right" && "text-right")}
                  >
                    {c.header}
                  </TableHead>
                ))}
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className={cn(first.capitalize && "capitalize")}>
                    {first.value(row)}
                    <span className="block text-xs whitespace-normal text-muted-foreground capitalize md:hidden">
                      {rest.map((c) => `${c.header}: ${c.value(row)}`).join(" · ")}
                    </span>
                  </TableCell>
                  {rest.map((c) => (
                    <TableCell
                      key={c.header}
                      className={cn(
                        "hidden md:table-cell",
                        c.align === "right" && "text-right tabular-nums",
                        c.muted && "text-muted-foreground",
                        c.capitalize && "capitalize",
                      )}
                    >
                      {c.value(row)}
                    </TableCell>
                  ))}
                  <TableCell className="text-right">{rowAction(row)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </section>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="text-lg font-medium">{children}</h2>;
}
