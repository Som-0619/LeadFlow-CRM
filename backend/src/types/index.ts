export interface CSVColumnInfo {
  index: number;
  name: string;
  sampleValues: string[];
}

export interface MappingSuggestion {
  csvColumn: string;
  crmField: string;
  confidence: number; // 0 to 1
  reasoning: string;
}

export interface HeaderMapping {
  csvColumn: string;
  crmField: string;
}

export interface ImportConfig {
  mappings: HeaderMapping[];
  skipRows?: number;
}

export interface ImportRecord {
  rowNumber: number;
  data: Record<string, string>;
  status: 'pending' | 'success' | 'failed';
  errors?: string[];
}

export interface ImportJob {
  id: string;
  filename: string;
  status: 'uploaded' | 'mapped' | 'processing' | 'completed' | 'failed';
  totalRecords: number;
  processedRecords: number;
  successfulRecords: number;
  failedRecords: number;
  createdAt: string;
  updatedAt: string;
  importedRecords?: any[];
  skippedRecords?: any[];
}
