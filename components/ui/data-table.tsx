"use client";

import { useTable, type ColumnDef, type RowData } from "@tanstack/react-table";

import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from "@/components/ui/table";

import { features, type DataTableFeatures } from "@/lib/data-table-features";
import { Pagination } from "./pagination";
import { Separator } from "./separator";
import { Skeleton } from "./skeleton";

interface PaginationState {
  pageIndex?: number;
  /**
   * The number of rows per page. Set to `Infinity` to place all rows on a
   * single page.
   */
  pageSize?: number;
}

interface DataTableProps<TData extends RowData> {
  columns: ColumnDef<DataTableFeatures, TData>[];
  data: TData[];
  initialState?: {
    pagination?: PaginationState;
  };
  /** id of the column that takes the leftover width (default: last column) */
  isPending?: boolean;
}
const DEFAULT_PAGINATION = {
  pageIndex: 0,
  pageSize: 80,
};

export function DataTable<TData extends RowData>({
  columns,
  data,
  initialState,
  // pagination,
  isPending = false,
}: DataTableProps<TData>) {
  const initialStateUser = {
    ...initialState,
    pagination: {
      ...DEFAULT_PAGINATION,
      ...initialState?.pagination,
    },
  };

  const table = useTable({
    features,
    data,
    columns,
    initialState: initialStateUser,
  });

  const rows = table.getRowModel().rows;
  const headers = table.getHeaderGroups()[0]?.headers ?? [];
  const minOf = (h: (typeof headers)[number]) =>
    h.column.columnDef.minSize ?? 40;

  const rowStyle = {
    gridTemplateColumns: headers
      .map((h, i) =>
        i === headers.length - 1
          ? `minmax(${h.getSize()}px, 1fr)` // kolom terakhir menyerap sisa
          : `${h.getSize()}px`,
      )
      .join(" "),
  };

  const minTableWidth = headers.reduce((sum, h) => sum + minOf(h), 0);
  // const skeletonRowCount = pagination?.meta?.pageSize ?? 10;

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-md border">
      <table
        role="table"
        style={{ minWidth: minTableWidth }}
        className="flex min-h-0 w-full flex-1 flex-col text-sm"
      >
        <TableHeader
          role="rowgroup"
          className="block shrink-0 overflow-y-hidden"
        >
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow
              key={headerGroup.id}
              role="row"
              className="grid items-center bg-blue-100"
              style={rowStyle}
            >
              {headerGroup.headers.map((header) => (
                <TableHead
                  key={header.id}
                  role="columnheader"
                  className="flex items-center font-semibold"
                >
                  <span className="min-w-0 flex-1 truncate">
                    {!isPending ? (
                      header.isPlaceholder ? null : (
                        <table.FlexRender header={header} />
                      )
                    ) : (
                      <Skeleton className="w-full h-full" />
                    )}
                  </span>
                  <div
                    onMouseDown={header.getResizeHandler()}
                    onTouchStart={header.getResizeHandler()}
                    className="w-1 shrink-0 cursor-col-resize select-none self-stretch touch-none hover:bg-blue-400"
                  />
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>

        <TableBody
          role="rowgroup"
          className="block min-h-0 flex-1 overflow-y-auto"
        >
          {isPending ? (
            // Render skeleton rows matching pageSize
            // Array.from({ length: skeletonRowCount }).map((_, rowIndex) => (
            Array.from({ length: 10 }).map((_, rowIndex) => (
              <TableRow
                key={`skeleton-row-${rowIndex}`}
                role="row"
                className="grid not-odd:bg-gray-100"
                style={rowStyle}
              >
                {headers.map((header) => (
                  <TableCell
                    key={`skeleton-cell-${header.id}`}
                    role="cell"
                    className="flex items-center min-w-0 truncate"
                  >
                    <Skeleton className="h-4 w-full" />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : rows.length ? (
            rows.map((row) => (
              <TableRow
                key={row.id}
                role="row"
                data-state={row.getIsSelected() && "selected"}
                className="grid not-odd:bg-gray-100"
                style={rowStyle}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    role="cell"
                    className="min-w-0 truncate"
                  >
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow role="row" className="grid">
              <TableCell role="cell" className="h-24 text-center">
                No results.
              </TableCell>
            </TableRow>
          )}
        </TableBody>

        <TableFooter role="rowgroup" className="block shrink-0">
          <TableRow role="row" className="grid place-content-end">
            <TableCell role="cell">
              <div className="flex gap-2 items-center">
                <div className="tabular-nums">
                  {rows.length === 0 ? (
                    "0 - 0"
                  ) : (
                    <>
                      {table.state.pagination.pageIndex *
                        table.state.pagination.pageSize +
                        1}
                      {" - "}
                      {Math.min(
                        (table.state.pagination.pageIndex + 1) *
                          table.state.pagination.pageSize,
                        data.length,
                      )}
                    </>
                  )}
                  {" / "}
                  {data.length}
                </div>
                <Separator orientation="vertical" />
                <Pagination
                  count={table.getPageCount()}
                  page={table.state.pagination.pageIndex + 1}
                  total={data.length}
                  pageSize={table.state.pagination.pageSize}
                  // Karena onChange component Pagination biasanya menerima (page) berbasis 1,
                  // sedangkan TanStack pakai index 0, kita sesuaikan jadi (page - 1)
                  onChange={(newPage) => table.setPageIndex(newPage - 1)}
                />
              </div>
            </TableCell>
          </TableRow>
        </TableFooter>
      </table>
    </div>
  );
}
