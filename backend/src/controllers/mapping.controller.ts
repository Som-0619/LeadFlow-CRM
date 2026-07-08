import { Request, Response, NextFunction } from 'express';
import { JobStore } from '../services/job.store';
import { CsvService } from '../services/csv.service';
import { GeminiService } from '../services/gemini.service';
import { logger } from '../utils/logger';

export class MappingController {
  /**
   * Get headers and AI mapping recommendations for an uploaded CSV
   */
  public static async getSuggestions(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const jobId = req.body.jobId || req.params.jobId;
      const job = JobStore.getJob(jobId);

      if (!job) {
        res.status(404).json({ success: false, message: 'Job not found' });
        return;
      }

      logger.info(`Analyzing CSV headers for job: ${jobId}`);
      const { columns, rowCount } = await CsvService.analyzeHeaders(job.filePath);
      
      // Update job with counted rows
      JobStore.updateJob(jobId, { totalRecords: rowCount });

      logger.info(`Reading CSV preview rows for job: ${jobId}`);
      const previewRows = await CsvService.readPreviewRows(job.filePath, 20);

      logger.info(`Requesting Gemini mapping suggestions for job: ${jobId}`);
      const suggestions = await GeminiService.suggestMappings(columns);

      res.status(200).json({
        success: true,
        jobId,
        columns,
        suggestions,
        previewRows
      });
    } catch (error) {
      next(error);
    }
  }
}
