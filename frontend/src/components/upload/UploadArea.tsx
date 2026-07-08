'use client';

import React from 'react';
import { useDropzone, FileRejection } from 'react-dropzone';
import { Upload, FileWarning, HelpCircle } from 'lucide-react';

interface UploadAreaProps {
  onFileSelect: (file: File) => void;
  error: string | null;
  setError: (err: string | null) => void;
}

export function UploadArea({ onFileSelect, error, setError }: UploadAreaProps) {
  const onDrop = (acceptedFiles: File[], fileRejections: FileRejection[]) => {
    setError(null);

    if (fileRejections.length > 0) {
      const rejection = fileRejections[0];
      const isSizeError = rejection.errors.some(e => e.code === 'file-too-large');
      const isTypeError = rejection.errors.some(e => e.code === 'file-invalid-type');

      if (isSizeError) {
        setError('File size exceeds the 10 MB limit.');
      } else if (isTypeError) {
        setError('Only CSV files (.csv) are accepted.');
      } else {
        setError(rejection.errors[0]?.message || 'File validation failed.');
      }
      return;
    }

    if (acceptedFiles.length > 0) {
      onFileSelect(acceptedFiles[0]);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
      'application/vnd.ms-excel': ['.csv']
    },
    maxSize: 10 * 1024 * 1024, // 10 MB
    multiple: false
  });

  const badges = [
    'Facebook Lead Export',
    'Google Ads Export',
    'Excel Sheets',
    'Real Estate CRM',
    'Marketing Lists'
  ];

  return (
    <div className="w-full flex flex-col space-y-5">
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-lg p-10 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200 bg-card
          ${isDragActive ? 'border-primary bg-orange-50/5 dark:bg-orange-950/5' : 'border-border hover:border-gray-300 dark:hover:border-gray-700'}
        `}
      >
        <input {...getInputProps()} />
        
        {/* Upload Icon Illustration */}
        <div className="h-12 w-12 rounded-full bg-orange-50 dark:bg-orange-950/10 flex items-center justify-center text-primary mb-4 transition-transform duration-300 hover:scale-105">
          <Upload className="h-6 w-6" />
        </div>

        <p className="text-sm font-semibold text-foreground mb-1">
          Drop your CSV file here
        </p>
        <p className="text-xs text-muted-foreground mb-4">
          or <span className="text-primary font-bold hover:underline">Click to browse</span>
        </p>

        {/* Requirements Indicator */}
        <div className="flex items-center space-x-2 text-[10px] text-muted-foreground/80 bg-secondary px-3 py-1.5 rounded-md border border-border">
          <span>Supported format: CSV (Max 10MB)</span>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-md border border-red-200 bg-red-50 text-red-700 dark:bg-red-950/10 dark:border-red-900/30 dark:text-red-400 text-xs flex items-center space-x-2 animate-in fade-in duration-200">
          <FileWarning className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Suggested Template Badges */}
      <div className="flex flex-col space-y-2 items-center text-center">
        <span className="text-[10px] font-bold text-muted-foreground/75 uppercase tracking-wider flex items-center gap-1">
          Common formats supported <HelpCircle className="h-3 w-3 text-muted-foreground/50" />
        </span>
        <div className="flex flex-wrap justify-center gap-1.5 max-w-md">
          {badges.map((badge, idx) => (
            <span
              key={idx}
              className="text-[10px] px-2.5 py-1 rounded bg-secondary text-secondary-foreground border border-border font-medium select-none"
            >
              {badge}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
