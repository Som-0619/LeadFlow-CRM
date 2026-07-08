import fs from 'fs';
import csvParser from 'csv-parser';
import { CSVColumnInfo, HeaderMapping } from '../types';
import { logger } from '../utils/logger';

export class CsvService {
  /**
   * Reads a CSV file's headers and extracts sample values for mapping suggestions.
   */
  public static async analyzeHeaders(filePath: string): Promise<{ columns: CSVColumnInfo[]; rowCount: number }> {
    return new Promise((resolve, reject) => {
      const columns: Map<string, string[]> = new Map();
      const headers: string[] = [];
      let rowCount = 0;

      fs.createReadStream(filePath, 'utf8')
        .pipe(
          csvParser({
            mapHeaders: ({ header }) => header.trim(),
            mapValues: ({ value }) => (value ? value.trim() : '')
          })
        )
        .on('headers', (hdrList) => {
          hdrList.forEach((header: string) => {
            const clean = header.trim();
            headers.push(clean);
            columns.set(clean, []);
          });
        })
        .on('data', (row) => {
          const isBlank = Object.values(row).every(v => v === '');
          if (!isBlank) {
            rowCount++;
            if (rowCount <= 5) {
              headers.forEach((header) => {
                const val = row[header];
                if (val !== undefined && val !== null && val !== '') {
                  columns.get(header)?.push(val);
                }
              });
            }
          }
        })
        .on('end', () => {
          const result: CSVColumnInfo[] = headers.map((name, index) => ({
            index,
            name,
            sampleValues: columns.get(name) || []
          }));
          resolve({ columns: result, rowCount });
        })
        .on('error', (error) => {
          logger.error('Error analyzing CSV headers', error);
          reject(error);
        });
    });
  }

  /**
   * Reads the first few rows of a CSV for data table previewing.
   */
  public static async readPreviewRows(filePath: string, maxRows: number = 20): Promise<Record<string, string>[]> {
    return new Promise((resolve, reject) => {
      const rows: Record<string, string>[] = [];
      let rowCount = 0;

      fs.createReadStream(filePath, 'utf8')
        .pipe(
          csvParser({
            mapHeaders: ({ header }) => header.trim(),
            mapValues: ({ value }) => (value ? value.trim() : '')
          })
        )
        .on('data', (row) => {
          const isBlank = Object.values(row).every(v => v === '');
          if (!isBlank) {
            rowCount++;
            if (rowCount <= maxRows) {
              rows.push(row);
            }
          }
        })
        .on('end', () => {
          resolve(rows);
        })
        .on('error', (error) => {
          logger.error('Error reading preview rows', error);
          reject(error);
        });
    });
  }

  /**
   * Full stream parser return structure.
   */
  public static async parseCsvFile(
    filePath: string,
    maxRowsToReturn: number = 100
  ): Promise<{
    headers: string[];
    rows: Record<string, string>[];
    stats: {
      rows: number;
      columns: number;
      emptyRows: number;
    };
  }> {
    return new Promise((resolve, reject) => {
      const rows: Record<string, string>[] = [];
      let headers: string[] = [];
      let totalRows = 0;
      let emptyRows = 0;

      fs.createReadStream(filePath, 'utf8')
        .pipe(
          csvParser({
            mapHeaders: ({ header }) => header.trim(),
            mapValues: ({ value }) => (value ? value.trim() : '')
          })
        )
        .on('headers', (hdrList: string[]) => {
          headers = hdrList.map((h) => h.trim());
        })
        .on('data', (row: Record<string, string>) => {
          const isBlank = Object.values(row).every((v) => v === '');
          if (isBlank) {
            emptyRows++;
          } else {
            totalRows++;
            if (rows.length < maxRowsToReturn) {
              rows.push(row);
            }
          }
        })
        .on('end', () => {
          resolve({
            headers,
            rows,
            stats: {
              rows: totalRows,
              columns: headers.length,
              emptyRows
            }
          });
        })
        .on('error', (error) => {
          logger.error('Error parsing CSV file via stream', error);
          reject(error);
        });
    });
  }

  /**
   * Parses the CSV file and maps records based on provided configurations.
   */
  public static async parseAndMap(
    filePath: string,
    mappings: HeaderMapping[]
  ): Promise<any[]> {
    return new Promise((resolve, reject) => {
      const records: any[] = [];
      
      fs.createReadStream(filePath)
        .pipe(csvParser())
        .on('data', (row) => {
          const mappedRecord: Record<string, any> = {};
          
          mappings.forEach((mapping) => {
            const originalValue = row[mapping.csvColumn];
            if (originalValue !== undefined) {
              mappedRecord[mapping.crmField] = originalValue;
            }
          });
          
          records.push(mappedRecord);
        })
        .on('end', () => {
          resolve(records);
        })
        .on('error', (error) => {
          logger.error('Error parsing CSV records', error);
          reject(error);
        });
    });
  }
}
