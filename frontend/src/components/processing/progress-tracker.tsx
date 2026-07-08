'use client';

import React from 'react';
import { CheckCircle2, Circle, Loader2 } from 'lucide-react';
import { Progress } from '../ui/progress';

interface ProgressTrackerProps {
  progress: number;
  estimatedSecondsLeft: number;
  currentStage?: string;
}

export function ProgressTracker({ progress, estimatedSecondsLeft, currentStage }: ProgressTrackerProps) {
  const steps = [
    { label: 'Uploading', min: 0 },
    { label: 'Parsing CSV', min: 15 },
    { label: 'Understanding Schema', min: 30 },
    { label: 'Extracting Records', min: 40 },
    { label: 'Validating', min: 85 },
    { label: 'Completed', min: 98 }
  ];

  return (
    <div className="bg-card border border-border rounded-lg p-8 w-full max-w-xl mx-auto flex flex-col space-y-6 shadow-sm">
      
      {/* Title & Estimator */}
      <div className="text-center space-y-1.5">
        <h3 className="text-sm font-semibold text-foreground">Importing Leads</h3>
        <p className="text-xs text-muted-foreground">
          {progress < 100 ? (
            `Estimated time remaining: ${estimatedSecondsLeft}s`
          ) : (
            'All records processed successfully!'
          )}
        </p>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1">
        <Progress value={progress} />
        <div className="flex justify-between text-[10px] text-muted-foreground font-medium">
          <span>{Math.round(progress)}%</span>
          <span>100%</span>
        </div>
      </div>

      {/* Current Stage Text Banner */}
      {currentStage && progress < 100 && (
        <div className="p-2.5 rounded bg-orange-50/30 dark:bg-orange-950/5 border border-primary/10 text-center">
          <span className="text-[10px] uppercase font-bold text-primary tracking-wider animate-pulse">
            Current Stage: {currentStage}
          </span>
        </div>
      )}

      {/* Steps List */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
        {steps.map((step, index) => {
          const isDone = progress > (steps[index + 1]?.min ?? 99) || (index === steps.length - 1 && progress >= 100);
          
          let isActive = false;
          if (currentStage) {
            isActive = step.label.toLowerCase() === currentStage.toLowerCase();
          } else {
            isActive = progress >= step.min && !isDone;
          }

          return (
            <div
              key={index}
              className={`flex items-center space-x-3 p-3 rounded-md border transition-all duration-200
                ${isActive ? 'border-primary/45 bg-orange-50/10 dark:bg-orange-950/10 shadow-xs' : 'border-border bg-gray-50/20'}
              `}
            >
              {isDone ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
              ) : isActive ? (
                <Loader2 className="h-4 w-4 text-primary animate-spin shrink-0" />
              ) : (
                <Circle className="h-4 w-4 text-muted-foreground shrink-0" />
              )}
              <span
                className={`text-xs font-medium
                  ${isActive ? 'text-foreground font-semibold' : isDone ? 'text-muted-foreground' : 'text-muted-foreground/60'}
                `}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>

    </div>
  );
}

export default ProgressTracker;
