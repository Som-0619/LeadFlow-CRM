'use client';

import React, { useState, useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  ColumnDef,
  flexRender,
  SortingState
} from '@tanstack/react-table';
import {
  Search,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileJson,
  FileSpreadsheet,
  Sparkles,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';

interface LeadRecord {
  id?: string;
  name?: string;
  email?: string;
  country_code?: string;
  mobile_without_country_code?: string;
  phone?: string;
  company?: string;
  companyName?: string;
  city?: string;
  country?: string;
  crm_status?: string;
  status?: string;
  lead_owner?: string;
  leadOwner?: string;
  confidence?: number;
  description?: string;
  reasoning?: string;
  crm_note?: string;
  data_source?: string;
  possession_time?: string;
  created_at?: string;
}

import { MappingSuggestion } from '../../types';

interface ResultsTableProps {
  data: LeadRecord[];
  suggestions: MappingSuggestion[];
}

const statusLabelMap: Record<string, { label: string; variant: 'success' | 'secondary' | 'danger' | 'info' }> = {
  GOOD_LEAD_FOLLOW_UP: { label: 'Good Lead', variant: 'success' },
  DID_NOT_CONNECT: { label: 'No Contact', variant: 'secondary' },
  BAD_LEAD: { label: 'Bad Lead', variant: 'danger' },
  SALE_DONE: { label: 'Sale Won', variant: 'info' }
};

const crmFieldLabels: Record<string, string> = {
  name: 'Name',
  email: 'Email',
  country_code: 'Country Code',
  mobile_without_country_code: 'Mobile Number',
  company: 'Company',
  city: 'City',
  state: 'State',
  country: 'Country',
  lead_owner: 'Lead Owner',
  crm_status: 'Lead Status',
  crm_note: 'CRM Notes',
  data_source: 'Data Source',
  possession_time: 'Possession Time',
  description: 'Description',
  created_at: 'Created At'
};

const formatReasoning = (sug: MappingSuggestion) => {
  const reason = sug.reasoning || '';
  const cleanReason = reason.toLowerCase();
  
  if (cleanReason.includes('person names') || sug.crmField === 'name') {
    return 'because values resembled person names.';
  }
  if (cleanReason.includes('follow-up') || sug.crmField === 'crm_note') {
    return 'because it contained follow-up comments.';
  }
  if (cleanReason.includes('organization') || cleanReason.includes('company') || sug.crmField === 'company') {
    return 'using organizational keywords.';
  }
  if (sug.crmField === 'email') {
    return 'because values resembled email contact patterns.';
  }
  if (sug.crmField === 'mobile_without_country_code') {
    return 'because values resembled phone dialing sequences.';
  }
  if (sug.crmField === 'city' || sug.crmField === 'country' || sug.crmField === 'state') {
    return 'using geographical address matchers.';
  }

  // General clean-up fallback
  if (reason.startsWith('Mapped via keyword similarity')) {
    return `using key pattern similarities for ${crmFieldLabels[sug.crmField] || sug.crmField}.`;
  }
  
  return reason.charAt(0).toLowerCase() + reason.slice(1);
};

export function ResultsTable({ data, suggestions }: ResultsTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  
  // Track expanded row ID
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);

  const columns = useMemo<ColumnDef<LeadRecord>[]>(
    () => [
      {
        id: 'expander',
        header: () => null,
        cell: ({ row }) => {
          const isExpanded = expandedRowId === row.id;
          return (
            <button
              onClick={() => setExpandedRowId(isExpanded ? null : row.id)}
              className="p-1 text-muted-foreground hover:text-primary transition-colors cursor-pointer"
              title="Toggle AI Explanation"
            >
              {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          );
        }
      },
      {
        accessorKey: 'name',
        header: ({ column }) => (
          <button
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className="flex items-center space-x-1 hover:text-foreground font-semibold cursor-pointer"
          >
            <span>Name</span>
            <ArrowUpDown className="h-3 w-3 text-muted-foreground" />
          </button>
        ),
        cell: ({ row }) => (
          <span className="font-semibold text-foreground">{row.original.name || 'Unnamed Lead'}</span>
        )
      },
      {
        accessorKey: 'email',
        header: 'Email',
        cell: ({ row }) => <span className="text-muted-foreground">{row.original.email || '-'}</span>
      },
      {
        accessorKey: 'mobile_without_country_code',
        header: 'Phone',
        cell: ({ row }) => {
          const cc = row.original.country_code || '';
          const ph = row.original.mobile_without_country_code || row.original.phone || '';
          return <span className="text-muted-foreground">{ph ? `${cc} ${ph}`.trim() : '-'}</span>;
        }
      },
      {
        accessorKey: 'company',
        header: 'Company',
        cell: ({ row }) => <span className="text-muted-foreground">{row.original.company || row.original.companyName || '-'}</span>
      },
      {
        accessorKey: 'city',
        header: 'Location',
        cell: ({ row }) => {
          const city = row.original.city || '';
          const country = row.original.country || '';
          const location = [city, country].filter(Boolean).join(', ');
          return <span className="text-muted-foreground">{location || '-'}</span>;
        }
      },
      {
        accessorKey: 'crm_status',
        header: 'Status',
        cell: ({ row }) => {
          const val = row.original.crm_status || row.original.status || 'GOOD_LEAD_FOLLOW_UP';
          const config = statusLabelMap[val] || { label: val, variant: 'default' };
          return <Badge variant={config.variant}>{config.label}</Badge>;
        }
      },
      {
        accessorKey: 'lead_owner',
        header: 'Lead Owner',
        cell: ({ row }) => {
          const owner = row.original.lead_owner || row.original.leadOwner || 'Unassigned';
          const initials = owner.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase();
          return (
            <div className="flex items-center space-x-1.5">
              <div className="h-5 w-5 rounded-full bg-orange-100 dark:bg-orange-950/20 text-[9px] text-primary flex items-center justify-center font-bold">
                {initials || 'U'}
              </div>
              <span className="text-muted-foreground">{owner}</span>
            </div>
          );
        }
      },
      {
        accessorKey: 'confidence',
        header: ({ column }) => (
          <button
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            className="flex items-center space-x-1 hover:text-foreground font-semibold cursor-pointer"
          >
            <span>Confidence</span>
            <ArrowUpDown className="h-3 w-3 text-muted-foreground" />
          </button>
        ),
        cell: ({ row }) => {
          const val = row.original.confidence || 0;
          let color = 'text-emerald-600 dark:text-emerald-400';
          if (val < 90 && val >= 70) color = 'text-amber-600 dark:text-amber-400';
          else if (val < 70) color = 'text-rose-600 dark:text-rose-400';
          return (
            <div className="flex items-center space-x-1 font-semibold">
              <span className={color}>{val}%</span>
            </div>
          );
        }
      },
      {
        id: 'actions',
        cell: ({ row }) => {
          const isExpanded = expandedRowId === row.id;
          return (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-primary hover:bg-primary/5"
              onClick={() => setExpandedRowId(isExpanded ? null : row.id)}
            >
              <Eye className="h-3.5 w-3.5 mr-1" />
              Explain
            </Button>
          );
        }
      }
    ],
    [expandedRowId]
  );

  // Filter rows based on status dropdown
  const filteredData = useMemo(() => {
    if (statusFilter === 'all') return data;
    return data.filter((item) => {
      const s = item.crm_status || item.status || 'GOOD_LEAD_FOLLOW_UP';
      return s === statusFilter;
    });
  }, [data, statusFilter]);

  const table = useReactTable({
    data: filteredData,
    columns,
    state: {
      sorting,
      globalFilter
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: 10
      }
    }
  });

  // Client-side JSON Exporter
  const downloadJSON = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(data, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `crm_imported_leads_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Client-side CSV Exporter
  const downloadCSV = () => {
    if (data.length === 0) return;
    
    // Pick headers from first record
    const headers = Object.keys(data[0] || {}).filter((k) => k !== 'id') as (keyof LeadRecord)[];
    const csvRows = [
      headers.join(','),
      ...data.map((row) =>
        headers
          .map((fieldName) => {
            const val = row[fieldName];
            const escaped = ('' + (val !== undefined && val !== null ? val : '')).replace(/"/g, '""');
            return `"${escaped}"`;
          })
          .join(',')
      )
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csvRows.join('\n'));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', csvContent);
    downloadAnchor.setAttribute('download', `crm_imported_leads_${Date.now()}.csv`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="space-y-4">
      
      {/* Controls Row */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="search"
            value={globalFilter ?? ''}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Search imported leads..."
            className="w-full h-9 rounded-md border border-border bg-card pl-9 pr-4 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring transition-colors"
          />
        </div>

        {/* Filters and Downloader triggers */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Status Dropdown */}
          <div className="flex items-center space-x-2 shrink-0">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
              Filter Status:
            </span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-md bg-card border border-border px-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring transition-colors cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="GOOD_LEAD_FOLLOW_UP">Good Lead</option>
              <option value="DID_NOT_CONNECT">No Contact</option>
              <option value="BAD_LEAD">Bad Lead</option>
              <option value="SALE_DONE">Sale Won</option>
            </select>
          </div>

          <div className="flex items-center space-x-2 shrink-0 ml-auto md:ml-0">
            <Button
              variant="outline"
              size="sm"
              onClick={downloadJSON}
              className="h-9 px-3 flex items-center space-x-1.5"
              title="Download JSON"
            >
              <FileJson className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">JSON</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={downloadCSV}
              className="h-9 px-3 flex items-center space-x-1.5"
              title="Download CSV"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">CSV</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="border border-border rounded-lg overflow-hidden bg-card shadow-xs">
        <div className="overflow-x-auto w-full">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id} className="bg-secondary/40 border-b border-border">
                  {headerGroup.headers.map((header) => (
                    <th key={header.id} className="p-3 font-semibold text-foreground whitespace-nowrap">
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
                table.getRowModel().rows.map((row, idx) => {
                  const isExpanded = expandedRowId === row.id;
                  return (
                    <React.Fragment key={row.id}>
                      <tr
                        className={`border-b border-border/50 hover:bg-gray-50/50 dark:hover:bg-gray-900/30 transition-colors
                          ${idx % 2 === 0 ? 'bg-card' : 'bg-secondary/10'}
                          ${isExpanded ? 'bg-orange-50/5 dark:bg-orange-950/5' : ''}
                        `}
                      >
                        {row.getVisibleCells().map((cell) => (
                          <td key={cell.id} className="p-3 whitespace-nowrap">
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </td>
                        ))}
                      </tr>

                      {/* Expandable Explanation Panel */}
                      {isExpanded && (
                        <tr className="bg-orange-50/5 dark:bg-orange-950/5 border-b border-border">
                          <td colSpan={columns.length} className="p-4">
                            <div className="bg-card border border-primary/10 rounded-md p-4 space-y-2 max-w-3xl shadow-2xs">
                              <div className="flex items-center space-x-1.5 text-primary font-semibold text-[10px] uppercase tracking-wider">
                                <Sparkles className="h-3.5 w-3.5" />
                                <span>AI Lead Mapping Explanation</span>
                              </div>
                              <p className="text-foreground text-xs leading-relaxed font-medium">
                                {row.original.description || row.original.reasoning || ''}
                              </p>
                              {row.original.crm_note && (
                                <div className="text-muted-foreground mt-2 border-t border-border pt-2 text-[11px] leading-relaxed">
                                  <strong>CRM Notes / Remarks:</strong> {row.original.crm_note}
                                </div>
                              )}

                              {/* Dynamic Mapping Explanations List */}
                              {suggestions && suggestions.length > 0 && (
                                <div className="mt-3 border-t border-border pt-3 space-y-1.5">
                                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                                    Why AI mapped this information:
                                  </span>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1">
                                    {suggestions.map((sug, idx) => {
                                      if (sug.crmField === 'ignore' || sug.crmField === 'unknown') return null;
                                      const friendlyField = crmFieldLabels[sug.crmField] || sug.crmField;
                                      return (
                                        <div key={idx} className="bg-secondary/35 border border-border/50 rounded p-2 flex flex-col space-y-1">
                                          <div className="flex items-center space-x-1.5 text-[10px] font-medium text-foreground">
                                            <span className="font-bold text-primary bg-card px-1.5 py-0.5 rounded border border-border select-none">
                                              {sug.csvColumn}
                                            </span>
                                            <span className="text-muted-foreground">↓</span>
                                            <span>Mapped to <strong className="text-foreground">{friendlyField}</strong></span>
                                          </div>
                                          <p className="text-[10px] text-muted-foreground leading-normal">
                                            {formatReasoning(sug)}
                                          </p>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-muted-foreground font-medium pt-2 border-t border-border/40">
                                <span>Data Source: <strong className="text-foreground">{row.original.data_source || 'CSV Upload'}</strong></span>
                                <span>Timeline: <strong className="text-foreground">{row.original.possession_time || 'Immediate'}</strong></span>
                                <span>Date Ingested: <strong className="text-foreground">{new Date(row.original.created_at || Date.now()).toLocaleString()}</strong></span>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={columns.length} className="p-8 text-center text-muted-foreground">
                    No matching records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {table.getPageCount() > 1 && (
          <div className="p-3 bg-secondary/20 border-t border-border flex justify-between items-center text-[10px] font-medium text-muted-foreground">
            <span>
              Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()} ({filteredData.length} records)
            </span>
            <div className="flex items-center space-x-1">
              <Button
                variant="outline"
                size="sm"
                className="h-7 px-2"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-7 px-2"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}

export default ResultsTable;
