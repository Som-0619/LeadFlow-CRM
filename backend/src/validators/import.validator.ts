import { z } from 'zod';

const crmFields = z.enum([
  'created_at',
  'name',
  'email',
  'country_code',
  'mobile_without_country_code',
  'company',
  'city',
  'state',
  'country',
  'lead_owner',
  'crm_status',
  'crm_note',
  'data_source',
  'possession_time',
  'description',
  'unknown',
  'ignore'
]);

export const HeaderMappingSchema = z.object({
  csvColumn: z.string().min(1, 'CSV column name cannot be empty'),
  crmField: crmFields
});

export const AnalyzeRequestSchema = z.object({
  body: z.object({
    jobId: z.string().min(1, 'jobId is required')
  })
});

export const ExtractRequestSchema = z.object({
  body: z.object({
    jobId: z.string().min(1, 'jobId is required'),
    mappings: z.array(HeaderMappingSchema).min(1, 'At least one mapping is required')
  })
});
