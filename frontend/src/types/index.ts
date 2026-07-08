export interface CSVColumnInfo {
  index: number;
  name: string;
  sampleValues: string[];
}

export interface MappingSuggestion {
  csvColumn: string;
  crmField: string;
  confidence: number;
  reasoning: string;
}

export interface HeaderMapping {
  csvColumn: string;
  crmField: string;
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
}

export interface ImportRecord {
  id: string;
  name: string;
  email: string;
  phone?: string;
  companyName?: string;
  company?: string;
  city: string;
  country?: string;
  country_code?: string;
  mobile_without_country_code?: string;
  status?: 'GOOD_LEAD_FOLLOW_UP' | 'DID_NOT_CONNECT' | 'BAD_LEAD' | 'SALE_DONE';
  crm_status?: 'GOOD_LEAD_FOLLOW_UP' | 'DID_NOT_CONNECT' | 'BAD_LEAD' | 'SALE_DONE';
  leadOwner?: string;
  lead_owner?: string;
  confidence: number;
  description?: string;
  reasoning?: string;
  crm_note?: string;
  data_source?: string;
  possession_time?: string;
  created_at?: string;
}

export interface SkippedRecord {
  rowNumber: number;
  name?: string;
  email?: string;
  phone?: string;
  reason: string;
}
