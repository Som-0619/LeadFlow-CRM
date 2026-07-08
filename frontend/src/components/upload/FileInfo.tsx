'use client';

import React from 'react';
import { FileText, Calendar, HardDrive } from 'lucide-react';

interface FileInfoProps {
  file: File;
}

export function FileInfo({ file }: FileInfoProps) {
  // Format File Size
  const formatSize = (bytes: number) => {
    const kb = bytes / 1024;
    return kb > 1024 ? `${(kb / 1024).toFixed(2)} MB` : `${kb.toFixed(1)} KB`;
  };

  // Format Date
  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="w-full bg-card border border-border rounded-lg p-5 flex flex-col space-y-4 shadow-xs">
      <div className="flex items-center space-x-3.5">
        <div className="p-3 bg-orange-50 dark:bg-orange-950/15 text-primary rounded-lg shrink-0">
          <FileText className="h-6 w-6" />
        </div>
        <div className="flex flex-col min-w-0">
          <span className="text-xs font-bold text-foreground truncate max-w-xs md:max-w-md" title={file.name}>
            {file.name}
          </span>
          <span className="text-[10px] text-muted-foreground mt-0.5">
            Ready to be processed and mapped by AI
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 border-t border-border pt-4 text-xs">
        {/* File Size */}
        <div className="flex items-center space-x-2 text-muted-foreground">
          <HardDrive className="h-4 w-4 text-muted-foreground/60" />
          <div className="flex flex-col">
            <span className="text-[10px] font-semibold text-muted-foreground/70 uppercase tracking-wider">
              File Size
            </span>
            <span className="text-foreground font-semibold mt-0.5">
              {formatSize(file.size)}
            </span>
          </div>
        </div>

        {/* Modification Date */}
        <div className="flex items-center space-x-2 text-muted-foreground">
          <Calendar className="h-4 w-4 text-muted-foreground/60" />
          <div className="flex flex-col">
            <span className="text-[10px] font-semibold text-muted-foreground/70 uppercase tracking-wider">
              Last Modified
            </span>
            <span className="text-foreground font-semibold mt-0.5">
              {formatDate(file.lastModified)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default FileInfo;
