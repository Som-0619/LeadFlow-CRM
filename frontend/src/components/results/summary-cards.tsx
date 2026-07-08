import React from 'react';
import { UserCheck, UserX, Copy, AlertTriangle, Sparkles, Clock } from 'lucide-react';
import { Card, CardContent } from '../ui/card';

interface SummaryCardsProps {
  stats: {
    imported: number;
    skipped: number;
    duplicates: number;
    missingContact: number;
    avgConfidence: number;
    avgTimeMs: number;
  };
}

export function SummaryCards({ stats }: SummaryCardsProps) {
  const cards = [
    {
      title: 'Imported Leads',
      value: stats.imported.toLocaleString(),
      description: 'Successfully parsed and synced to CRM',
      icon: UserCheck,
      iconColor: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-950/15',
    },
    {
      title: 'Skipped Leads',
      value: stats.skipped.toLocaleString(),
      description: 'Records that failed critical validation',
      icon: UserX,
      iconColor: 'text-rose-500 bg-rose-50 dark:bg-rose-950/15',
    },
    {
      title: 'Duplicates Identified',
      value: stats.duplicates.toLocaleString(),
      description: 'Matched with existing contacts',
      icon: Copy,
      iconColor: 'text-amber-500 bg-amber-50 dark:bg-amber-950/15',
    },
    {
      title: 'Missing Info',
      value: stats.missingContact.toLocaleString(),
      description: 'No email address or phone number',
      icon: AlertTriangle,
      iconColor: 'text-slate-500 bg-slate-100 dark:bg-slate-800/60',
    },
    {
      title: 'AI Confidence',
      value: `${stats.avgConfidence}%`,
      description: 'Average confidence score of mapped columns',
      icon: Sparkles,
      iconColor: 'text-blue-500 bg-blue-50 dark:bg-blue-950/15',
    },
    {
      title: 'Processing Speed',
      value: `${(stats.avgTimeMs / 1000).toFixed(2)}s`,
      description: 'Total time to validate and ingest records',
      icon: Clock,
      iconColor: 'text-purple-500 bg-purple-50 dark:bg-purple-950/15',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <Card key={idx} className="hover:shadow-xs transition-shadow">
            <CardContent className="p-4 flex items-start justify-between">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
                  {card.title}
                </span>
                <span className="text-xl font-bold text-foreground block">
                  {card.value}
                </span>
                <span className="text-[10px] text-muted-foreground block">
                  {card.description}
                </span>
              </div>
              <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${card.iconColor} shrink-0`}>
                <Icon className="h-4 w-4" />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export default SummaryCards;
