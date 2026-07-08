'use client';

import React from 'react';
import { ArrowDown, Sparkles } from 'lucide-react';
import { Badge } from '../ui/badge';

interface ColumnMappingCardProps {
  csvColumn: string;
  sampleValues: string[];
  suggestedField: string;
  confidence: number;
  reasoning: string;
  onMappingChange: (crmField: string) => void;
}

const CRM_FIELDS = [
  { value: 'name', label: 'Full Name' },
  { value: 'email', label: 'Email' },
  { value: 'country_code', label: 'Country Code' },
  { value: 'mobile_without_country_code', label: 'Mobile Number' },
  { value: 'company', label: 'Company' },
  { value: 'city', label: 'City' },
  { value: 'state', label: 'State' },
  { value: 'country', label: 'Country' },
  { value: 'lead_owner', label: 'Lead Owner' },
  { value: 'crm_status', label: 'Lead Status' },
  { value: 'crm_note', label: 'CRM Note' },
  { value: 'data_source', label: 'Data Source' },
  { value: 'possession_time', label: 'Possession Time' },
  { value: 'description', label: 'Description' },
  { value: 'created_at', label: 'Created At' },
  { value: 'unknown', label: 'Unknown / Unmapped' },
  { value: 'ignore', label: 'Skip Column' }
];

export function ColumnMappingCard({
  csvColumn,
  sampleValues,
  suggestedField,
  confidence,
  reasoning,
  onMappingChange
}: ColumnMappingCardProps) {
  
  // Get confidence badge color
  const getConfidenceVariant = (conf: number) => {
    if (conf >= 90) return 'success';
    if (conf >= 70) return 'warning';
    return 'danger';
  };

  return (
    <div className="bg-card text-card-foreground border border-border rounded-lg p-4 flex flex-col space-y-4 hover:border-gray-300 dark:hover:border-gray-700 transition-colors shadow-xs">
      
      {/* Top Row: CSV Header -> Confidence */}
      <div className="flex justify-between items-start gap-2 min-w-0">
        <div className="flex flex-col space-y-1 min-w-0 flex-1">
          <span className="text-xs font-bold text-foreground truncate" title={csvColumn}>
            {csvColumn}
          </span>
          <span className="text-[10px] text-muted-foreground truncate">
            Samples: {sampleValues.slice(0, 3).join(', ') || 'No data'}
          </span>
        </div>
        <div className="flex items-center space-x-1.5 shrink-0">
          <Badge variant={getConfidenceVariant(confidence)}>
            {confidence}% Match
          </Badge>
        </div>
      </div>

      {/* Connection Indicator */}
      <div className="flex justify-center h-2 -my-1 text-muted-foreground/60">
        <ArrowDown className="h-3 w-3" />
      </div>

      {/* Bottom Row: Selector Override */}
      <div className="flex flex-col space-y-1.5">
        <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
          Maps to CRM Field
        </label>
        <select
          value={suggestedField}
          onChange={(e) => onMappingChange(e.target.value)}
          className="w-full h-9 rounded-md bg-secondary border border-border px-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring transition-colors cursor-pointer"
        >
          {CRM_FIELDS.map((field) => (
            <option key={field.value} value={field.value}>
              {field.label}
            </option>
          ))}
        </select>
      </div>

      {/* AI Explanation / Reasoning */}
      <div className="flex items-start space-x-2 text-[10px] text-muted-foreground bg-gray-50/50 dark:bg-gray-900/10 p-2.5 rounded-md border border-border/40">
        <Sparkles className="h-3 w-3 text-primary shrink-0 mt-0.5" />
        <span className="leading-relaxed">{reasoning}</span>
      </div>

    </div>
  );
}

export default ColumnMappingCard;
