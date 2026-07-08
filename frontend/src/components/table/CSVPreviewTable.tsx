'use client';

import React, { useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  ColumnDef
} from '@tanstack/react-table';
import { Skeleton } from '../ui/skeleton';

interface CSVPreviewTableProps {
  headers: string[];
  rows: Record<string, string>[];
  totalCount: number;
  isLoading?: boolean;
}

export function CSVPreviewTable({ headers, rows, totalCount, isLoading = false }: CSVPreviewTableProps) {
  
  // Memoize columns definition for TanStack Table
  const columns = useMemo<ColumnDef<Record<string, string>>[]>(
    () =>
      headers.map((header) => ({
        accessorKey: header,
        header: () => <span className="font-semibold text-foreground">{header}</span>,
        cell: (info) => <span className="text-muted-foreground">{info.getValue() as string || '-'}</span>
      })),
    [headers]
  );

  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel()
  });

  if (isLoading) {
    return (
      <div className="border border-border rounded-lg overflow-hidden bg-card shadow-xs">
        <div className="p-4 space-y-3">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-full" />
        </div>
      </div>
    );
  }

  if (!headers || headers.length === 0) {
    return (
      <div className="border border-border rounded-lg p-8 text-center text-xs text-muted-foreground bg-card">
        No CSV data loaded.
      </div>
    );
  }

  return (
    <div className="flex flex-col border border-border rounded-lg overflow-hidden bg-card shadow-xs">
      {/* Scrollable Container */}
      <div className="overflow-auto max-h-[500px] w-full">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="bg-secondary sticky top-0 z-20 border-b border-border shadow-[inset_0_-1px_0_0_rgba(0,0,0,0.1)]">
                {headerGroup.headers.map((header) => (
                  <th key={header.id} className="p-3 font-semibold text-foreground whitespace-nowrap bg-secondary">
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.length > 0 ? (
              table.getRowModel().rows.map((row, idx) => (
                <tr
                  key={row.id}
                  className={`border-b border-border/50 hover:bg-gray-50/50 dark:hover:bg-gray-900/30 transition-colors
                    ${idx % 2 === 0 ? 'bg-card' : 'bg-secondary/15'}
                  `}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="p-3 whitespace-nowrap">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={headers.length} className="p-8 text-center text-muted-foreground">
                  No preview records available.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Footer statistics */}
      <div className="p-3 bg-secondary/35 border-t border-border flex justify-between items-center text-[10px] font-medium text-muted-foreground">
        <span>Showing first {rows.length} rows of {totalCount.toLocaleString()} total records</span>
        <span className="bg-card px-2 py-0.5 rounded border border-border font-semibold select-none">
          Client-side Preview
        </span>
      </div>
    </div>
  );
}

export default CSVPreviewTable;
