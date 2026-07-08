'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp, AlertCircle } from 'lucide-react';
import { SkippedRecord } from '../../types';
import { Badge } from '../ui/badge';

interface SkippedRecordsProps {
  records: SkippedRecord[];
}

export function SkippedRecords({ records }: SkippedRecordsProps) {
  const [isOpen, setIsOpen] = useState(false);

  if (!records || records.length === 0) return null;

  return (
    <div className="border border-border rounded-lg overflow-hidden bg-card shadow-xs">
      
      {/* Header / Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-4 flex items-center justify-between bg-gray-50/50 dark:bg-gray-900/10 hover:bg-gray-100/30 dark:hover:bg-gray-950/20 transition-colors text-left cursor-pointer"
      >
        <div className="flex items-center space-x-2.5">
          <AlertCircle className="h-4 w-4 text-amber-500 shrink-0" />
          <div className="flex flex-col">
            <span className="text-xs font-semibold text-foreground">
              Skipped Records ({records.length})
            </span>
            <span className="text-[10px] text-muted-foreground">
              These contacts were omitted during validation to prevent CRM data corruption.
            </span>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <Badge variant="warning">{records.length} Omitted</Badge>
          {isOpen ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          )}
        </div>
      </button>

      {/* Collapsible Content */}
      {isOpen && (
        <div className="border-t border-border overflow-x-auto max-h-[300px] w-full">
          <table className="w-full text-left border-collapse text-[11px]">
            <thead>
              <tr className="bg-secondary/25 border-b border-border text-muted-foreground">
                <th className="p-2.5 font-bold">Row #</th>
                <th className="p-2.5 font-bold">Reported Name</th>
                <th className="p-2.5 font-bold">Email</th>
                <th className="p-2.5 font-bold">Phone</th>
                <th className="p-2.5 font-bold">Omission Reason</th>
              </tr>
            </thead>
            <tbody>
              {records.map((record, index) => (
                <tr
                  key={index}
                  className="border-b border-border/40 hover:bg-rose-50/5 dark:hover:bg-rose-950/5 transition-colors"
                >
                  <td className="p-2.5 font-mono text-muted-foreground">
                    #{record.rowNumber}
                  </td>
                  <td className="p-2.5 font-medium text-foreground">
                    {record.name || <span className="italic text-muted-foreground/60">Anonymous</span>}
                  </td>
                  <td className="p-2.5 text-muted-foreground">
                    {record.email || <span className="italic text-muted-foreground/40">missing</span>}
                  </td>
                  <td className="p-2.5 text-muted-foreground">
                    {record.phone || <span className="italic text-muted-foreground/40">missing</span>}
                  </td>
                  <td className="p-2.5">
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-100 dark:bg-rose-950/20 dark:text-rose-400 dark:border-rose-900/30">
                      {record.reason}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

    </div>
  );
}

export default SkippedRecords;
