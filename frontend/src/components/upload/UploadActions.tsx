'use client';

import React from 'react';
import { Trash2, FileSpreadsheet } from 'lucide-react';
import { Button } from '../ui/button';

interface UploadActionsProps {
  onRemove: () => void;
  onReplace: () => void;
  onProcess: () => void;
  isProcessing?: boolean;
}

export function UploadActions({ onRemove, onReplace, onProcess, isProcessing = false }: UploadActionsProps) {
  return (
    <div className="flex flex-col sm:flex-row justify-between items-center gap-3 border-t border-border pt-5 w-full">
      <div className="flex items-center space-x-2 w-full sm:w-auto">
        <Button
          variant="outline"
          size="sm"
          onClick={onRemove}
          disabled={isProcessing}
          className="w-full sm:w-auto text-rose-600 border-rose-200 hover:text-rose-700 dark:border-rose-950/30 hover:bg-rose-50/50 dark:hover:bg-rose-950/10 cursor-pointer"
        >
          <Trash2 className="h-4 w-4 mr-2" />
          Remove File
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={onReplace}
          disabled={isProcessing}
          className="w-full sm:w-auto cursor-pointer"
        >
          Replace File
        </Button>
      </div>
      
      <Button
        variant="primary"
        size="md"
        onClick={onProcess}
        isLoading={isProcessing}
        className="w-full sm:w-auto px-6 cursor-pointer"
      >
        <FileSpreadsheet className="h-4 w-4 mr-2" />
        Analyze & Map Fields
      </Button>
    </div>
  );
}

export default UploadActions;
