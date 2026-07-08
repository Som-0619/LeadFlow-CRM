'use client';

import React from 'react';
import { Columns, ListFilter, Rows, AlertCircle } from 'lucide-react';
import { Card, CardContent } from '../ui/card';

interface CSVStatsProps {
  rowCount: number;
  colCount: number;
  missingCount: number;
  headerCount: number;
}

export function CSVStats({ rowCount, colCount, missingCount, headerCount }: CSVStatsProps) {
  const stats = [
    {
      title: 'Total Rows',
      value: rowCount.toLocaleString(),
      description: 'Records parsed from CSV file',
      icon: Rows,
      iconColor: 'text-orange-500 bg-orange-50 dark:bg-orange-950/15',
    },
    {
      title: 'Total Columns',
      value: colCount.toLocaleString(),
      description: 'Fields detected in header row',
      icon: Columns,
      iconColor: 'text-blue-500 bg-blue-50 dark:bg-blue-950/15',
    },
    {
      title: 'Missing Values',
      value: missingCount.toLocaleString(),
      description: 'Blank data fields detected',
      icon: AlertCircle,
      iconColor: 'text-amber-500 bg-amber-50 dark:bg-amber-950/15',
    },
    {
      title: 'Detected Headers',
      value: headerCount.toLocaleString(),
      description: 'Standard mappings available',
      icon: ListFilter,
      iconColor: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-950/15',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
      {stats.map((stat, idx) => {
        const Icon = stat.icon;
        return (
          <Card key={idx} className="hover:shadow-xs transition-shadow">
            <CardContent className="p-4 flex items-start justify-between">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  {stat.title}
                </span>
                <span className="text-lg font-bold text-foreground block">
                  {stat.value}
                </span>
                <span className="text-[10px] text-muted-foreground block">
                  {stat.description}
                </span>
              </div>
              <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${stat.iconColor} shrink-0`}>
                <Icon className="h-4 w-4" />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export default CSVStats;
