import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';
import { JobStore } from '../services/job.store';
import { CsvService } from '../services/csv.service';
import { CrmService } from '../services/crm.service';
import { GeminiService } from '../services/gemini.service';
import { logger } from '../utils/logger';

const generateId = () => {
  return randomUUID();
};


// Active SSE client connections map: jobId -> express Response[]
const activeClients = new Map<string, Response[]>();

function broadcast(jobId: string, data: any) {
  const clients = activeClients.get(jobId);
  if (clients) {
    clients.forEach((res) => {
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    });
  }
}

function updateJobAndBroadcast(
  jobId: string,
  jobUpdates: any,
  stage: string,
  progress: number,
  estTime: number
) {
  if (Object.keys(jobUpdates).length > 0) {
    JobStore.updateJob(jobId, jobUpdates);
  }
  broadcast(jobId, {
    jobId,
    stage,
    progress,
    estimatedTimeSeconds: estTime,
    status: 'processing'
  });
}

export class ImportController {
  /**
   * Upload CSV file and create a job
   */
  public static async uploadFile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.file) {
        res.status(400).json({ success: false, message: 'No CSV file uploaded' });
        return;
      }

      const jobId = generateId();
      
      // Store new job detail
      const job = JobStore.createJob(jobId, req.file.originalname, req.file.path);

      if (!job) {
        res.status(500).json({ success: false, message: 'Failed to initialize job metadata' });
        return;
      }

      res.status(200).json({ success: true, job });
    } catch (error) {
      next(error);
    }
  }

  /**
   * SSE Endpoint to register real-time updates listeners
   */
  public static async connectProgress(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { jobId } = req.params;

      // Set Server-Sent Events headers
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive'
      });

      // Write initial handshake connection confirm
      res.write(`data: ${JSON.stringify({ connected: true, jobId })}\n\n`);

      if (!activeClients.has(jobId)) {
        activeClients.set(jobId, []);
      }
      activeClients.get(jobId)!.push(res);

      req.on('close', () => {
        const clients = activeClients.get(jobId);
        if (clients) {
          const idx = clients.indexOf(res);
          if (idx !== -1) {
            clients.splice(idx, 1);
          }
          if (clients.length === 0) {
            activeClients.delete(jobId);
          }
        }
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Start the CSV import asynchronous extraction job in the background
   */
  public static async executeImport(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { jobId, mappings } = req.body;
      const job = JobStore.getJob(jobId);

      if (!job) {
        res.status(404).json({ success: false, message: 'Job not found' });
        return;
      }

      if (job.status === 'completed' || job.status === 'processing') {
        res.status(400).json({ success: false, message: `Job is already ${job.status}` });
        return;
      }

      // 1. Immediately return success response confirming background process has started
      res.status(202).json({
        success: true,
        message: 'Import process started in the background.',
        jobId
      });

      // 2. Spawn the asynchronous pipeline process
      (async () => {
        try {
          // Stage A: Uploading (100% completed since we are executing now)
          updateJobAndBroadcast(jobId, { status: 'processing' }, 'Uploading', 10, 2);

          // Stage B: Parsing CSV (20%)
          updateJobAndBroadcast(jobId, {}, 'Parsing CSV', 20, 2);
          const { rows } = await CsvService.parseCsvFile(job.filePath, 10000);
          JobStore.updateJob(jobId, { totalRecords: rows.length });

          // Stage C: Understanding Schema (35%)
          updateJobAndBroadcast(jobId, {}, 'Understanding Schema', 35, 1);

          // Stage D: Extracting Records (40% - 80% scale loop)
          const batchSize = 25;
          const rawExtracted: any[] = [];
          const skippedRecords: any[] = [];
          const totalBatches = Math.ceil(rows.length / batchSize);

          for (let i = 0; i < rows.length; i += batchSize) {
            const batchNum = Math.floor(i / batchSize) + 1;
            const remainingBatches = totalBatches - batchNum;
            const currentProgress = Math.round(40 + (batchNum / totalBatches) * 40); // 40% to 80%
            const estSeconds = Math.ceil(remainingBatches * 1.5) + 1;

            updateJobAndBroadcast(jobId, {}, 'Extracting Records', currentProgress, estSeconds);

            const batchRows = rows.slice(i, i + batchSize);
            const { imported, skipped } = await GeminiService.extractBatch(batchRows, mappings);

            const adjustedSkipped = skipped.map((s) => ({
              ...s,
              rowNumber: s.rowNumber ? s.rowNumber + i : i + 1
            }));

            rawExtracted.push(...imported);
            skippedRecords.push(...adjustedSkipped);
          }

          // Stage E: Validating (90%)
          updateJobAndBroadcast(jobId, {}, 'Validating', 90, 0);
          const validationResult = await CrmService.validateAndCleanRecords(rawExtracted);
          skippedRecords.push(...validationResult.skippedRecords);

          // Stage F: Completed (100%)
          const updatedJob = JobStore.updateJob(jobId, {
            status: 'completed',
            processedRecords: rows.length,
            successfulRecords: validationResult.importedRecords.length,
            failedRecords: skippedRecords.length,
            importedRecords: validationResult.importedRecords,
            skippedRecords
          });

          broadcast(jobId, {
            jobId,
            stage: 'Completed',
            progress: 100,
            estimatedTimeSeconds: 0,
            status: 'completed',
            successCount: validationResult.importedRecords.length,
            failedCount: skippedRecords.length
          });

          // Disconnect all SSE clients
          const clients = activeClients.get(jobId);
          if (clients) {
            clients.forEach((c) => c.end());
            activeClients.delete(jobId);
          }
        } catch (err) {
          logger.error(`Background import job failed: ${jobId}`, err);
          JobStore.updateJob(jobId, { status: 'failed' });
          broadcast(jobId, {
            jobId,
            stage: 'Completed',
            progress: 100,
            estimatedTimeSeconds: 0,
            status: 'failed',
            error: err instanceof Error ? err.message : 'Unknown background error'
          });
          const clients = activeClients.get(jobId);
          if (clients) {
            clients.forEach((c) => c.end());
            activeClients.delete(jobId);
          }
        }
      })();
    } catch (error) {
      next(error);
    }
  }

  /**
   * Retrieve completed results
   */
  public static async getImportResults(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { jobId } = req.params;
      const job = JobStore.getJob(jobId);

      if (!job) {
        res.status(404).json({ success: false, message: 'Job not found' });
        return;
      }

      res.status(200).json({
        success: true,
        job,
        importedRecords: job.importedRecords || [],
        skippedRecords: job.skippedRecords || []
      });
    } catch (error) {
      next(error);
    }
  }
}
