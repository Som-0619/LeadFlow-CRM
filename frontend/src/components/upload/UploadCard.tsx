'use client';

import React, { useState } from 'react';
import { UploadArea } from './UploadArea';
import { FileInfo } from './FileInfo';
import { UploadActions } from './UploadActions';

interface UploadCardProps {
  onFileSelect: (file: File) => void;
  onProcess: (file: File) => void;
  isProcessing?: boolean;
}

export function UploadCard({ onFileSelect, onProcess, isProcessing = false }: UploadCardProps) {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
    setError(null);
    onFileSelect(selectedFile);
  };

  const handleRemove = () => {
    setFile(null);
    setError(null);
  };

  const handleReplace = () => {
    setFile(null);
    setError(null);
  };

  const handleProcess = () => {
    if (file) {
      onProcess(file);
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto flex flex-col space-y-4 animate-in fade-in duration-300">
      {!file ? (
        <UploadArea
          onFileSelect={handleFileSelect}
          error={error}
          setError={setError}
        />
      ) : (
        <div className="space-y-4">
          <FileInfo file={file} />
          <UploadActions
            onRemove={handleRemove}
            onReplace={handleReplace}
            onProcess={handleProcess}
            isProcessing={isProcessing}
          />
        </div>
      )}
    </div>
  );
}

export default UploadCard;
