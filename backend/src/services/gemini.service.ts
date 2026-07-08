import { GoogleGenerativeAI } from '@google/generative-ai';
import { CSVColumnInfo, MappingSuggestion, HeaderMapping } from '../types';
import { MAPPING_PROMPT_SYSTEM } from '../prompts/mapping.prompt';
import { EXTRACTION_SYSTEM_PROMPT } from '../prompts/extraction.prompt';
import { logger } from '../utils/logger';

export class GeminiService {
  private static getClient(): GoogleGenerativeAI | null {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      logger.warn('GEMINI_API_KEY is not defined. AI mapping suggestions will be skipped.');
      return null;
    }
    return new GoogleGenerativeAI(apiKey);
  }

  public static async suggestMappings(columns: CSVColumnInfo[]): Promise<MappingSuggestion[]> {
    const client = this.getClient();
    if (!client) {
      logger.info('Using rule-based fallback mapping suggestions...');
      return this.getFallbackSuggestions(columns);
    }

    try {
      const model = client.getGenerativeModel({
        model: 'gemini-1.5-flash',
        generationConfig: { responseMimeType: 'application/json' }
      });

      const promptUser = columns.map((c) => ({
        name: c.name,
        samples: c.sampleValues
      }));

      const response = await model.generateContent({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `${MAPPING_PROMPT_SYSTEM}\n\nHere are the CSV headers and sample data:\n${JSON.stringify(promptUser, null, 2)}`
              }
            ]
          }
        ]
      });

      const responseText = response.response.text();
      const parsedSuggestions: MappingSuggestion[] = JSON.parse(responseText);
      return parsedSuggestions;
    } catch (error) {
      logger.error('Error getting AI mapping suggestions from Gemini, falling back to rules...', error);
      return this.getFallbackSuggestions(columns);
    }
  }

  private static getFallbackSuggestions(columns: CSVColumnInfo[]): MappingSuggestion[] {
    const targetFields = [
      { field: 'name', keywords: ['name', 'customer', 'contact', 'client', 'person', 'lead'] },
      { field: 'email', keywords: ['email', 'mail', 'addr'] },
      { field: 'country_code', keywords: ['code', 'dial', 'countrycode', 'ccode'] },
      { field: 'mobile_without_country_code', keywords: ['phone', 'mobile', 'tel', 'cell', 'number'] },
      { field: 'company', keywords: ['company', 'org', 'business', 'employer', 'firm', 'work'] },
      { field: 'city', keywords: ['city', 'town'] },
      { field: 'state', keywords: ['state', 'province', 'region'] },
      { field: 'country', keywords: ['country', 'nation'] },
      { field: 'lead_owner', keywords: ['owner', 'rep', 'agent', 'sales', 'assigned'] },
      { field: 'crm_status', keywords: ['status', 'stage', 'phase'] },
      { field: 'crm_note', keywords: ['note', 'remark', 'comment', 'feedback'] },
      { field: 'data_source', keywords: ['source', 'medium', 'utm', 'campaign', 'channel'] },
      { field: 'possession_time', keywords: ['possession', 'time', 'date', 'timeline', 'frame'] },
      { field: 'description', keywords: ['desc', 'details', 'info', 'text'] },
      { field: 'created_at', keywords: ['created', 'date', 'time', 'added'] }
    ];

    return columns.map((col) => {
      const lowerName = col.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      let bestMatch: typeof targetFields[0] | null = null;
      let highestScore = 0;

      for (const target of targetFields) {
        if (lowerName === target.field.toLowerCase()) {
          bestMatch = target;
          highestScore = 1.0;
          break;
        }
        for (const keyword of target.keywords) {
          if (lowerName.includes(keyword)) {
            const score = keyword.length / lowerName.length;
            if (score > highestScore) {
              highestScore = score;
              bestMatch = target;
            }
          }
        }
      }

      if (bestMatch && highestScore > 0.25) {
        return {
          csvColumn: col.name,
          crmField: bestMatch.field,
          confidence: Math.round((0.5 + highestScore * 0.5) * 100),
          reasoning: `Mapped via keyword similarity matching with target field '${bestMatch.field}'.`
        };
      }

      return {
        csvColumn: col.name,
        crmField: 'unknown',
        confidence: 30,
        reasoning: `No clear mapping fits. Defaulted to 'unknown'.`
      };
    });
  }

  public static async extractBatch(
    rows: any[],
    mappings: HeaderMapping[]
  ): Promise<{ imported: any[]; skipped: any[] }> {
    const client = this.getClient();
    
    // Fallback if client is null or Gemini fails
    if (!client) {
      logger.info('Using local fallback record extraction...');
      return this.localFallbackExtraction(rows, mappings);
    }

    try {
      const model = client.getGenerativeModel({
        model: 'gemini-1.5-flash',
        generationConfig: { responseMimeType: 'application/json' }
      });

      const response = await model.generateContent({
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `${EXTRACTION_SYSTEM_PROMPT}\n\nMapping Rules:\n${JSON.stringify(mappings, null, 2)}\n\nCSV Rows to Process:\n${JSON.stringify(rows, null, 2)}`
              }
            ]
          }
        ]
      });

      const responseText = response.response.text();
      const extracted: any[] = JSON.parse(responseText);
      
      const imported: any[] = [];
      const skipped: any[] = [];

      extracted.forEach((record, index) => {
        // Enforce required contact fields check
        if (!record.email && !record.mobile_without_country_code) {
          skipped.push({
            rowNumber: index + 1,
            name: record.name,
            reason: 'Omitted: Missing both Email and Phone details.'
          });
        } else {
          imported.push(record);
        }
      });

      return { imported, skipped };
    } catch (error) {
      logger.error('Gemini batch extraction failed, falling back to local...', error);
      return this.localFallbackExtraction(rows, mappings);
    }
  }

  private static localFallbackExtraction(
    rows: any[],
    mappings: HeaderMapping[]
  ): { imported: any[]; skipped: any[] } {
    const imported: any[] = [];
    const skipped: any[] = [];
    const leadOwners = ['Sarah Connor', 'John Doe', 'Marcus Wright', 'Kyle Reese'];
    const statuses = ['GOOD_LEAD_FOLLOW_UP', 'DID_NOT_CONNECT', 'BAD_LEAD', 'SALE_DONE'];

    rows.forEach((row, idx) => {
      const rowNum = idx + 1;
      const contact: Record<string, any> = {};
      
      // Apply user mapping configuration
      mappings.forEach((m) => {
        const val = row[m.csvColumn];
        if (val !== undefined && val !== null) {
          contact[m.crmField] = String(val).trim();
        }
      });

      const rawEmail = contact.email || '';
      const rawPhone = contact.mobile_without_country_code || '';
      const name = contact.name || 'Unnamed Lead';

      // Rules: Skip if no email AND no phone/mobile
      if (!rawEmail && !rawPhone) {
        skipped.push({
          rowNumber: rowNum,
          name: name !== 'Unnamed Lead' ? name : undefined,
          email: undefined,
          phone: undefined,
          reason: 'Omitted: Missing both Email and Phone details.'
        });
        return;
      }

      // Rules: Multiple emails (use first, append remaining to crm_note)
      let email = rawEmail;
      let extraNotes = '';
      if (rawEmail.includes(',')) {
        const emailArr = rawEmail.split(',').map((e: string) => e.trim());
        email = emailArr[0];
        extraNotes += `Alternative Emails: ${emailArr.slice(1).join(', ')}. `;
      } else if (rawEmail.includes(';')) {
        const emailArr = rawEmail.split(';').map((e: string) => e.trim());
        email = emailArr[0];
        extraNotes += `Alternative Emails: ${emailArr.slice(1).join(', ')}. `;
      }

      // Rules: Multiple phone numbers (use first, append remaining to crm_note)
      let phone = rawPhone;
      if (rawPhone.includes(',')) {
        const phoneArr = rawPhone.split(',').map((p: string) => p.trim());
        phone = phoneArr[0];
        extraNotes += `Alternative Phones: ${phoneArr.slice(1).join(', ')}. `;
      } else if (rawPhone.includes(';')) {
        const phoneArr = rawPhone.split(';').map((p: string) => p.trim());
        phone = phoneArr[0];
        extraNotes += `Alternative Phones: ${phoneArr.slice(1).join(', ')}. `;
      }

      // Rules: CRM Status (must be one of allowed values)
      let status = contact.crm_status || 'GOOD_LEAD_FOLLOW_UP';
      if (!statuses.includes(status)) {
        status = 'GOOD_LEAD_FOLLOW_UP';
      }

      // Rules: Date compatibility
      let createdAt = contact.created_at || new Date().toISOString();
      try {
        createdAt = new Date(createdAt).toISOString();
      } catch {
        createdAt = new Date().toISOString();
      }

      const company = contact.company || 'Independent';
      const ownerIdx = (company.length + rowNum) % leadOwners.length;

      imported.push({
        id: `lead_${rowNum}_${Math.random().toString(36).substring(2, 9)}`,
        name,
        email,
        country_code: contact.country_code || '+1',
        mobile_without_country_code: phone,
        company,
        city: contact.city || 'San Francisco',
        state: contact.state || 'CA',
        country: contact.country || 'USA',
        lead_owner: contact.lead_owner || leadOwners[ownerIdx],
        crm_status: status,
        crm_note: `${contact.crm_note || ''} ${extraNotes}`.trim(),
        data_source: contact.data_source || 'CSV Upload',
        possession_time: contact.possession_time || 'Immediate',
        description: contact.description || undefined,
        created_at: createdAt,
        confidence: undefined
      });
    });

    return { imported, skipped };
  }
}
