import { ImportJob } from '../types';

export class JobStore {
  private static jobs: Map<string, ImportJob & { filePath: string }> = new Map();

  public static createJob(id: string, filename: string, filePath: string): ImportJob {
    const job: ImportJob & { filePath: string } = {
      id,
      filename,
      filePath,
      status: 'uploaded',
      totalRecords: 0,
      processedRecords: 0,
      successfulRecords: 0,
      failedRecords: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    this.jobs.set(id, job);
    return job;
  }

  public static getJob(id: string): (ImportJob & { filePath: string }) | undefined {
    return this.jobs.get(id);
  }

  public static updateJob(id: string, updates: Partial<ImportJob>): ImportJob | undefined {
    const job = this.jobs.get(id);
    if (!job) return undefined;
    const updated = { ...job, ...updates, updatedAt: new Date().toISOString() };
    this.jobs.set(id, updated);
    return updated;
  }

  public static getAllJobs(): ImportJob[] {
    return Array.from(this.jobs.values()).map(({ filePath, ...rest }) => rest);
  }
}
