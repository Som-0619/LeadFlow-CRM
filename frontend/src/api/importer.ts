import { apiClient } from './client';
import { ImportJob, CSVColumnInfo, MappingSuggestion, HeaderMapping, ImportRecord, SkippedRecord } from '../types';

export interface UploadResponse {
  success: boolean;
  message: string;
  job: ImportJob;
}

export interface SuggestionsResponse {
  success: boolean;
  jobId: string;
  columns: CSVColumnInfo[];
  suggestions: MappingSuggestion[];
  previewRows: Record<string, string>[];
}

export interface ExecuteResponse {
  success: boolean;
  message: string;
  jobId: string;
}

export interface ResultsResponse {
  success: boolean;
  job: ImportJob;
  importedRecords: ImportRecord[];
  skippedRecords: SkippedRecord[];
}

export const importerApi = {
  uploadCsv(file: File): Promise<UploadResponse> {
    return apiClient.uploadFile<UploadResponse>('/upload', file);
  },

  getSuggestions(jobId: string): Promise<SuggestionsResponse> {
    return apiClient.post<SuggestionsResponse>('/analyze', { jobId });
  },

  executeImport(jobId: string, mappings: HeaderMapping[]): Promise<ExecuteResponse> {
    return apiClient.post<ExecuteResponse>('/extract', { jobId, mappings });
  },

  getResults(jobId: string): Promise<ResultsResponse> {
    return apiClient.get<ResultsResponse>(`/extract/results/${jobId}`);
  }
};
