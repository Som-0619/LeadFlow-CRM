import React from 'react';
import { cn } from '../../utils/cn';

interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number; // 0 to 100
}

export const Progress = ({ className, value, ...props }: ProgressProps) => {
  return (
    <div className={cn("w-full bg-secondary h-2.5 rounded-full overflow-hidden", className)} {...props}>
      <div
        className="bg-primary h-full rounded-full transition-all duration-300 ease-out"
        style={{ width: `${Math.min(Math.max(value, 0), 100)}%` }}
      />
    </div>
  );
};

export default Progress;
