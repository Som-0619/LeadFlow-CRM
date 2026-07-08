'use client';

import React, { useState } from 'react';
import { ImportRecord } from '../../types';

interface DashboardChartsProps {
  data: ImportRecord[];
}

export function DashboardCharts({ data }: DashboardChartsProps) {
  const [activeLineIdx, setActiveLineIdx] = useState<number | null>(null);
  const [activeDonutIdx, setActiveDonutIdx] = useState<number | null>(null);

  // 1. Dynamic Donut Chart Data Calculation
  const statusCounts = {
    'Good Lead': 0,
    'Sale Done': 0,
    'No Connect': 0,
    'Bad Lead': 0
  };

  data.forEach((lead) => {
    const status = lead.crm_status || lead.status || '';
    if (status === 'GOOD_LEAD_FOLLOW_UP') {
      statusCounts['Good Lead']++;
    } else if (status === 'SALE_DONE') {
      statusCounts['Sale Done']++;
    } else if (status === 'DID_NOT_CONNECT') {
      statusCounts['No Connect']++;
    } else if (status === 'BAD_LEAD') {
      statusCounts['Bad Lead']++;
    }
  });

  const donutData = [
    { status: 'Good Lead', count: statusCounts['Good Lead'], color: '#22C55E' },
    { status: 'Sale Done', count: statusCounts['Sale Done'], color: '#3B82F6' },
    { status: 'No Connect', count: statusCounts['No Connect'], color: '#F59E0B' },
    { status: 'Bad Lead', count: statusCounts['Bad Lead'], color: '#EF4444' }
  ];

  const totalDonutCount = donutData.reduce((acc, curr) => acc + curr.count, 0);
  const radius = 40;
  const circumference = 2 * Math.PI * radius; // ~251.32

  // 2. Dynamic Line Chart Data Calculation (Grouped by Month)
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthCounts: Record<string, number> = {};
  
  // Initialize the last 6 months with 0
  const last6Months: string[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const mName = months[d.getMonth()];
    last6Months.push(mName);
    monthCounts[mName] = 0;
  }

  // Populate counts from imported leads
  data.forEach((lead) => {
    const dateStr = lead.created_at;
    if (dateStr) {
      try {
        const d = new Date(dateStr);
        const mName = months[d.getMonth()];
        if (monthCounts[mName] !== undefined) {
          monthCounts[mName]++;
        }
      } catch {
        // Ignore invalid dates
      }
    }
  });

  const lineData = last6Months.map((m) => ({
    month: m,
    count: monthCounts[m]
  }));

  const totalLineCount = lineData.reduce((acc, curr) => acc + curr.count, 0);

  // Line chart coordinates helper
  const width = 500;
  const height = 180;
  const paddingX = 40;
  const paddingY = 30;
  
  const maxCount = Math.max(...lineData.map((d) => d.count), 10) * 1.1; // 10% headroom, min max is 10
  const points = lineData.map((d, index) => {
    const x = paddingX + (index * (width - 2 * paddingX)) / (lineData.length - 1);
    const y = height - paddingY - (d.count / maxCount) * (height - 2 * paddingY);
    return { x, y, ...d };
  });

  const pathD = points.reduce(
    (acc, p, index) => (index === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`),
    ''
  );

  const fillD = `${pathD} L ${points[points.length - 1].x} ${height - paddingY} L ${points[0].x} ${height - paddingY} Z`;

  let accumulatedPercent = 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* 1. Line Chart: Leads Over Time */}
      <div className="relative lg:col-span-2 bg-card border border-border rounded-lg p-5 flex flex-col space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">Leads Ingestion Trend</h3>
            <p className="text-[10px] text-muted-foreground mt-0.5">Ingested contacts history over the last 6 months.</p>
          </div>
          {totalLineCount > 0 ? (
            activeLineIdx !== null ? (
              <div className="text-right">
                <span className="text-[10px] text-muted-foreground uppercase block font-bold">
                  {lineData[activeLineIdx].month} Inflow
                </span>
                <span className="text-xs font-extrabold text-primary">
                  {lineData[activeLineIdx].count} Leads
                </span>
              </div>
            ) : (
              <div className="text-right text-[10px] text-muted-foreground font-medium">
                Hover nodes to inspect details
              </div>
            )
          ) : null}
        </div>

        {/* SVG Drawing */}
        <div className="relative flex-1 min-h-[160px] flex items-center justify-center">
          {totalLineCount === 0 ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4 bg-secondary/5 rounded-md">
              <span className="text-xs font-bold text-foreground">No ingestion history available</span>
              <span className="text-[10px] text-muted-foreground mt-1 max-w-xs">
                Inflow trends are plotted automatically once records are processed in the CSV importer.
              </span>
            </div>
          ) : null}

          <svg viewBox={`0 0 ${width} ${height}`} className={`w-full h-full overflow-visible ${totalLineCount === 0 ? 'opacity-20' : ''}`}>
            {/* Grid Lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((r, i) => {
              const y = paddingY + r * (height - 2 * paddingY);
              return (
                <line
                  key={i}
                  x1={paddingX}
                  y1={y}
                  x2={width - paddingX}
                  y2={y}
                  className="stroke-border/40"
                  strokeWidth={1}
                  strokeDasharray="4 4"
                />
              );
            })}

            {/* Gradient Fill under Path */}
            <path
              d={fillD}
              fill="url(#lineGradient)"
              className="opacity-10 dark:opacity-20 transition-all duration-300"
            />
            <defs>
              <linearGradient id="lineGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--primary)" />
                <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Main Line Path */}
            <path
              d={pathD}
              fill="none"
              stroke="var(--primary)"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-all duration-300"
            />

            {/* Data Dots & Interactive Areas */}
            {points.map((p, idx) => {
              const isHovered = activeLineIdx === idx;
              return (
                <g key={idx}>
                  {/* Outer glow ring on hover */}
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isHovered ? 8 : 4}
                    fill="var(--primary)"
                    className="opacity-30 transition-all duration-200"
                  />
                  {/* Center Dot */}
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isHovered ? 4.5 : 2.5}
                    fill="var(--card)"
                    stroke="var(--primary)"
                    strokeWidth={2}
                    className="transition-all duration-200"
                  />
                  {/* Invisible larger hover zone */}
                  {totalLineCount > 0 && (
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={24}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setActiveLineIdx(idx)}
                      onMouseLeave={() => setActiveLineIdx(null)}
                    />
                  )}
                </g>
              );
            })}

            {/* X-Axis Labels */}
            {points.map((p, idx) => (
              <text
                key={idx}
                x={p.x}
                y={height - 8}
                textAnchor="middle"
                className="fill-muted-foreground text-[10px] font-medium"
              >
                {p.month}
              </text>
            ))}
          </svg>
        </div>
      </div>

      {/* 2. Donut Chart: Status Distribution */}
      <div className="bg-card border border-border rounded-lg p-5 flex flex-col space-y-4">
        <div>
          <h3 className="text-xs font-bold text-foreground tracking-wider uppercase">Status Distribution</h3>
          <p className="text-[10px] text-muted-foreground mt-0.5">Deal progression breakdown metrics.</p>
        </div>

        <div className="flex-1 flex flex-col sm:flex-row lg:flex-col items-center justify-center gap-6">
          {/* Donut SVG */}
          <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
            {totalDonutCount === 0 ? (
              <div className="absolute inset-0 rounded-full border-4 border-dashed border-border flex flex-col items-center justify-center text-center">
                <span className="text-[10px] text-muted-foreground font-semibold">No Statuses</span>
              </div>
            ) : (
              <svg viewBox="0 0 120 120" className="w-full h-full overflow-visible">
                {donutData.map((d, idx) => {
                  if (d.count === 0) return null;
                  const percent = d.count / totalDonutCount;
                  const dashOffset = circumference - percent * circumference;
                  const rotation = accumulatedPercent * 360 - 90;
                  accumulatedPercent += percent;

                  const isHovered = activeDonutIdx === idx;
                  const strokeW = isHovered ? 15 : 11;

                  return (
                    <circle
                      key={idx}
                      cx={60}
                      cy={60}
                      r={radius}
                      fill="transparent"
                      stroke={d.color}
                      strokeWidth={strokeW}
                      strokeDasharray={circumference}
                      strokeDashoffset={dashOffset}
                      transform={`rotate(${rotation} 60 60)`}
                      className="transition-all duration-300 cursor-pointer"
                      style={{ strokeLinecap: 'round' }}
                      onMouseEnter={() => setActiveDonutIdx(idx)}
                      onMouseLeave={() => setActiveDonutIdx(null)}
                    />
                  );
                })}
              </svg>
            )}

            {/* Center Label */}
            {totalDonutCount > 0 && (
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[9px] text-muted-foreground font-bold uppercase leading-none">
                  {activeDonutIdx !== null ? donutData[activeDonutIdx].status : 'Total'}
                </span>
                <span className="text-base font-extrabold text-foreground mt-0.5 leading-none">
                  {activeDonutIdx !== null
                    ? donutData[activeDonutIdx].count
                    : totalDonutCount}
                </span>
                {activeDonutIdx !== null && (
                  <span className="text-[9px] font-medium text-emerald-600 mt-0.5 leading-none">
                    {Math.round((donutData[activeDonutIdx].count / totalDonutCount) * 100)}%
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Legends */}
          <div className="flex-1 w-full space-y-1.5 text-[10px]">
            {totalDonutCount === 0 ? (
              <div className="text-center text-[10px] text-muted-foreground p-3">
                No active records. Legend indicators will populate after import.
              </div>
            ) : (
              donutData.map((d, idx) => {
                const isHovered = activeDonutIdx === idx;
                return (
                  <div
                    key={idx}
                    className={`flex items-center justify-between p-1.5 rounded-md transition-colors cursor-pointer ${
                      isHovered ? 'bg-secondary/40' : ''
                    }`}
                    onMouseEnter={() => setActiveDonutIdx(idx)}
                    onMouseLeave={() => setActiveDonutIdx(null)}
                  >
                    <div className="flex items-center space-x-2">
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: d.color }}
                      />
                      <span className="font-medium text-muted-foreground">{d.status}</span>
                    </div>
                    <span className="font-bold text-foreground">{d.count}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

    </div>
  );
}
