"use client";

import * as React from "react";
import {
  type ColumnDef,
  type RowData,
  type SortingState,
  tableFeatures,
  useTable,
  rowSortingFeature,
  createSortedRowModel,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";

const ROW_HEIGHT_PX = 44;
const MAX_VISIBLE_ROWS = 12;

export interface DataTableColumnMeta {
  align?: "left" | "right";
  /** CSS width for the <col>; omit to let the browser split remaining space evenly under table-fixed layout. */
  width?: string;
  /** When true, the column header becomes clickable to toggle sort. */
  sortable?: boolean;
}

const dataTableFeatures = tableFeatures({
  rowSortingFeature,
  columnMeta: {} as DataTableColumnMeta,
});
type DataTableFeatures = typeof dataTableFeatures;

export type DataTableColumnDef<TData extends RowData> = ColumnDef<DataTableFeatures, TData>;

interface DataTableProps<TData extends RowData> {
  columns: DataTableColumnDef<TData>[];
  data: TData[];
  emptyTitle: string;
  emptyDescription: string;
  emptyAction?: React.ReactNode;
  /** Rendered below the table (e.g. Older/Newer keyset-pagination links) —
   * omitted entirely for callers that don't pass it, so this is additive and
   * doesn't change any existing caller's layout. */
  footer?: React.ReactNode;
  className?: string;
}

/**
 * Shared virtualized table: TanStack Table (v9) for column/row modeling,
 * TanStack Virtual for windowed rendering (only visible rows mount, even at
 * tens of thousands of rows — see docs/architecture/performance.md). Renders
 * a real <table> (not styled divs, per docs/design/accessibility.md) by
 * using top/bottom spacer <tr>s instead of absolutely-positioned rows, since
 * position:absolute would strip a <tr>'s table-row display and break column
 * alignment.
 */
export function DataTable<TData extends RowData>({
  columns,
  data,
  emptyTitle,
  emptyDescription,
  emptyAction,
  footer,
  className,
}: DataTableProps<TData>) {
  const scrollRef = React.useRef<HTMLDivElement>(null);

  const [sorting, setSorting] = React.useState<SortingState>([]);

  const table = useTable({
    features: dataTableFeatures,
    columns,
    data,
    state: { sorting },
    onSortingChange: setSorting,
    // @ts-expect-error rowModelFns exists at runtime but v9 types omit it
    rowModelFns: { sortedRowModel: createSortedRowModel() },
  });
  const rows = table.getRowModel().rows;

  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT_PX,
    getItemKey: (index) => rows[index].id,
    overscan: 8,
  });

  if (rows.length === 0) {
    const empty = (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
        className={footer ? undefined : className}
      />
    );
    if (!footer) return empty;
    return (
      <div className={className}>
        {empty}
        {footer}
      </div>
    );
  }

  const virtualRows = virtualizer.getVirtualItems();
  const paddingTop = virtualRows.length > 0 ? virtualRows[0].start : 0;
  const paddingBottom =
    virtualRows.length > 0
      ? virtualizer.getTotalSize() - virtualRows[virtualRows.length - 1].end
      : 0;

  const tableElement = (
    <div
      ref={scrollRef}
      // Focusable so the keyboard can scroll it (axe: scrollable-region-focusable).
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      className={cn(
        "relative w-full focus-ring overflow-auto rounded-xl border bg-card shadow-xs",
        footer ? undefined : className,
      )}
      style={{ maxHeight: ROW_HEIGHT_PX * MAX_VISIBLE_ROWS }}
    >
      <Table className="table-fixed">
        <colgroup>
          {columns.map((column, i) => (
            <col key={column.id ?? i} style={{ width: column.meta?.width }} />
          ))}
        </colgroup>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id} className="hover:bg-transparent">
              {headerGroup.headers.map((header) => {
                if (header.isPlaceholder) return <TableHead key={header.id} />;

                const isSortable = header.column.columnDef.meta?.sortable === true;
                const sorted = header.column.getIsSorted();

                return (
                  <TableHead
                    key={header.id}
                    aria-sort={
                      sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : undefined
                    }
                    className={cn(
                      "sticky top-0 z-sticky bg-card",
                      header.column.columnDef.meta?.align === "right" && "text-right",
                    )}
                  >
                    {isSortable ? (
                      // A real button, so sorting works from the keyboard.
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-md focus-ring select-none"
                      >
                        <table.FlexRender header={header} />
                        <span className="text-xs text-muted-foreground" aria-hidden>
                          {sorted === "asc" ? "▲" : sorted === "desc" ? "▼" : "⇅"}
                        </span>
                      </button>
                    ) : (
                      <table.FlexRender header={header} />
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {paddingTop > 0 && (
            <tr>
              <td colSpan={columns.length} style={{ height: paddingTop }} />
            </tr>
          )}
          {virtualRows.map((virtualRow) => {
            const row = rows[virtualRow.index];
            return (
              <TableRow key={row.id} data-index={virtualRow.index} ref={virtualizer.measureElement}>
                {row.getAllCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    className={cn(
                      "truncate tabular-nums",
                      cell.column.columnDef.meta?.align === "right" && "text-right",
                    )}
                  >
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            );
          })}
          {paddingBottom > 0 && (
            <tr>
              <td colSpan={columns.length} style={{ height: paddingBottom }} />
            </tr>
          )}
        </TableBody>
      </Table>
    </div>
  );

  if (!footer) return tableElement;
  return (
    <div className={className}>
      {tableElement}
      {footer}
    </div>
  );
}
