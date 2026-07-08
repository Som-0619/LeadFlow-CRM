import { logger } from '../utils/logger';

export interface ValidationResult {
  successCount: number;
  failedCount: number;
  importedRecords: any[];
  skippedRecords: any[];
}

export class CrmService {
  /**
   * Validates, cleans, normalizes, and deduplicates contacts retrieved from the AI parser.
   */
  public static async validateAndCleanRecords(contacts: any[]): Promise<ValidationResult> {
    logger.info(`Starting validation and cleaning for ${contacts.length} records...`);

    const importedRecords: any[] = [];
    const skippedRecords: any[] = [];

    const seenEmails = new Set<string>();
    const seenPhones = new Set<string>();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const allowedStatuses = ['GOOD_LEAD_FOLLOW_UP', 'BAD_LEAD', 'SALE_DONE', 'DID_NOT_CONNECT'];

    contacts.forEach((contact, index) => {
      const rowNum = contact.rowNumber || (index + 1);

      // 1. Clean Whitespace - trim all string values
      const cleaned: Record<string, any> = {};
      Object.keys(contact).forEach((key) => {
        const val = contact[key];
        cleaned[key] = typeof val === 'string' ? val.trim() : val;
      });

      const name = cleaned.name || 'Unnamed Lead';
      const email = cleaned.email || '';
      const phone = cleaned.mobile_without_country_code || cleaned.phone || '';
      const countryCode = cleaned.country_code || '';
      const status = cleaned.crm_status || 'GOOD_LEAD_FOLLOW_UP';
      const dateVal = cleaned.created_at || '';
      const dataSource = cleaned.data_source || '';

      // 2. Validate Essential Contact Fields (No Email and No Phone)
      if (!email && !phone) {
        skippedRecords.push({
          rowNumber: rowNum,
          name,
          reason: 'Omitted: Missing both Email and Phone details.'
        });
        return;
      }

      // 3. Validate Email format (if provided)
      if (email && !emailRegex.test(email)) {
        skippedRecords.push({
          rowNumber: rowNum,
          name,
          email,
          phone,
          reason: 'Validation Error: Invalid email format.'
        });
        return;
      }

      // 4. Normalize Phone number (keep digits and leading +)
      let normalizedPhone = '';
      if (phone) {
        normalizedPhone = phone.replace(/[^\d+]/g, '');
        if (normalizedPhone.replace('+', '').length < 5) {
          skippedRecords.push({
            rowNumber: rowNum,
            name,
            email,
            phone,
            reason: 'Validation Error: Phone number must have at least 5 digits.'
          });
          return;
        }
      }

      // 5. Normalize Country Code (if provided, fallback to blank if malformed)
      let finalCountryCode = countryCode;
      if (countryCode && !countryCode.startsWith('+') && !/^\d+$/.test(countryCode)) {
        finalCountryCode = '';
      }

      // 6. Validate Date (must be JavaScript compatible, fallback to now if malformed)
      let finalDate = new Date().toISOString();
      if (dateVal) {
        const parsedDate = new Date(dateVal);
        if (!isNaN(parsedDate.getTime())) {
          finalDate = parsedDate.toISOString();
        }
      }

      // 7. Normalize CRM Status (fallback to GOOD_LEAD_FOLLOW_UP if malformed)
      let finalStatus = status;
      if (status && !allowedStatuses.includes(status)) {
        finalStatus = 'GOOD_LEAD_FOLLOW_UP';
      }

      // 8. Normalize Data Source (fallback to CSV Upload if blank)
      const finalDataSource = dataSource || 'CSV Upload';

      // 9. Remove duplicates (based on email and phone details)
      if (email && seenEmails.has(email.toLowerCase())) {
        skippedRecords.push({
          rowNumber: rowNum,
          name,
          email,
          phone,
          reason: 'Duplicate Lead: Email exists in import batch.'
        });
        return;
      }

      if (normalizedPhone && seenPhones.has(normalizedPhone)) {
        skippedRecords.push({
          rowNumber: rowNum,
          name,
          email,
          phone: normalizedPhone,
          reason: 'Duplicate Lead: Phone number exists in import batch.'
        });
        return;
      }

      // Store in seen maps for batch deduplication
      if (email) seenEmails.add(email.toLowerCase());
      if (normalizedPhone) seenPhones.add(normalizedPhone);

      // Save standardized cleaned record
      importedRecords.push({
        ...cleaned,
        email: email.toLowerCase(),
        country_code: finalCountryCode,
        mobile_without_country_code: normalizedPhone,
        created_at: finalDate,
        crm_status: finalStatus,
        data_source: finalDataSource
      });
    });

    return {
      successCount: importedRecords.length,
      failedCount: skippedRecords.length,
      importedRecords,
      skippedRecords
    };
  }

  /**
   * Helper fallback to keep compatibility with old import controller naming
   */
  public static async importContacts(contacts: any[]): Promise<ValidationResult> {
    return this.validateAndCleanRecords(contacts);
  }
}
