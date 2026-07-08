'use client';

import React, { useState } from 'react';
import { FileText, ArrowLeft, RefreshCw, CheckCircle, FileSpreadsheet } from 'lucide-react';
import { Navbar } from '../components/shared/navbar';
import { Sidebar } from '../components/shared/sidebar';
import { UploadCard } from '../components/upload/UploadCard';
import { CSVPreviewTable } from '../components/table/CSVPreviewTable';
import { CSVStats } from '../components/table/CSVStats';
import { ColumnMappingCard } from '../components/mapping/column-mapping-card';
import { ProgressTracker } from '../components/processing/progress-tracker';
import { SummaryCards } from '../components/results/summary-cards';
import { ResultsTable } from '../components/results/results-table';
import { SkippedRecords } from '../components/results/skipped-records';
import { Button } from '../components/ui/button';
import { importerApi } from '../api/importer';
import { DashboardCharts } from '../components/shared/DashboardCharts';
import { BASE_URL } from '../api/client';
import { ImportJob, CSVColumnInfo, MappingSuggestion, HeaderMapping, ImportRecord, SkippedRecord } from '../types';
import Papa from 'papaparse';

export default function DashboardPage() {
  const [step, setStep] = useState<'upload' | 'preview' | 'processing' | 'results'>('upload');
  const [activeTab, setActiveTab] = useState<string>('import');
  
  // File details
  const [file, setFile] = useState<File | null>(null);
  const [fileSizeStr, setFileSizeStr] = useState('');
  const [uploadTimeStr, setUploadTimeStr] = useState('');
  
  // Local CSV parsing details
  const [job, setJob] = useState<ImportJob | null>(null);
  const [columns, setColumns] = useState<CSVColumnInfo[]>([]);
  const [previewRows, setPreviewRows] = useState<Record<string, string>[]>([]);
  const [mappings, setMappings] = useState<HeaderMapping[]>([]);
  const [suggestions, setSuggestions] = useState<MappingSuggestion[]>([]);
  
  // CSV statistics calculated on the client
  const [csvStats, setCsvStats] = useState({
    rowCount: 0,
    colCount: 0,
    missingCount: 0,
    headerCount: 0
  });

  // Processing state
  const [progress, setProgress] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);

  // Results state
  const [importedRecords, setImportedRecords] = useState<ImportRecord[]>([]);
  const [skippedRecords, setSkippedRecords] = useState<SkippedRecord[]>([]);
  const [stats, setStats] = useState({
    imported: 0,
    skipped: 0,
    duplicates: 0,
    missingContact: 0,
    avgConfidence: 0,
    avgTimeMs: 0
  });

  // UI state
  const [isParsing, setIsParsing] = useState(false);
  const [currentStage, setCurrentStage] = useState('');  // Profile settings state
  const [profile, setProfile] = useState({
    name: 'John Doe',
    email: 'john.doe@leadflow.io',
    role: 'Sales Director'
  });

  // UI state
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Triggered when file is uploaded or changed
  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
    setFileSizeStr((selectedFile.size / (1024 * 1024)).toFixed(2) + ' MB');
    setUploadTimeStr(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    
    // Parse headers on client side using PapaParse
    Papa.parse(selectedFile, {
      header: true,
      skipEmptyLines: true,
      preview: 20,
      complete: (results) => {
        const parsedRows = results.data as Record<string, string>[];
        const parsedHeaders = results.meta.fields || [];

        // Save preview rows (first 20 records)
        setPreviewRows(parsedRows.slice(0, 20));
        
        // Extract headers info with sample data values
        setColumns(
          parsedHeaders.map((name, index) => ({
            index,
            name,
            sampleValues: parsedRows.slice(0, 5).map((r) => r[name]).filter(Boolean)
          }))
        );

        // Count missing/empty fields
        let missingCount = 0;
        parsedRows.forEach((row) => {
          parsedHeaders.forEach((header) => {
            const val = row[header];
            if (val === undefined || val === null || String(val).trim() === '') {
              missingCount++;
            }
          });
        });

        // Set CSV statistics details
        setCsvStats({
          rowCount: parsedRows.length,
          colCount: parsedHeaders.length,
          missingCount,
          headerCount: parsedHeaders.length
        });

        // Setup mock job details to align with the wizard states
        setJob({
          id: `job_mock_${Date.now().toString(36)}`,
          filename: selectedFile.name,
          status: 'uploaded',
          totalRecords: parsedRows.length,
          processedRecords: 0,
          successfulRecords: 0,
          failedRecords: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });

        // Local similarity matcher for CRM field mappings suggestions
        const ruleSuggestions = parsedHeaders.map((hdr) => {
          const lower = hdr.toLowerCase().replace(/[^a-z0-9]/g, '');
          const targets = [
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
          
          let best = 'unknown';
          let highest = 0;
          for (const t of targets) {
            if (lower === t.field.toLowerCase()) {
              best = t.field;
              highest = 1.0;
              break;
            }
            for (const kw of t.keywords) {
              if (lower.includes(kw)) {
                const score = kw.length / lower.length;
                if (score > highest) {
                  highest = score;
                  best = t.field;
                }
              }
            }
          }

          return {
            csvColumn: hdr,
            crmField: highest > 0.25 ? best : 'unknown',
            confidence: highest > 0.25 ? Math.round((0.5 + highest * 0.5) * 100) : 30,
            reasoning: highest > 0.25 
              ? `Client-side keyword match with target CRM field '${best}'.`
              : `No clear mapping fits. Defaulted to 'unknown'.`
          };
        });

        setSuggestions(ruleSuggestions);
        
        // Update default mappings array
        const suggestedMappings = parsedHeaders.map((hdr) => {
          const sug = ruleSuggestions.find((s) => s.csvColumn === hdr);
          return {
            csvColumn: hdr,
            crmField: sug ? sug.crmField : 'unknown'
          };
        });
        setMappings(suggestedMappings);
        setIsParsing(false);
      },
      error: (error) => {
        console.error('PapaParse error', error);
        setErrorMessage(error.message || 'Failed to parse CSV file.');
        setIsParsing(false);
      }
    });
  };

  // Triggered when Confirm & Process is clicked on UploadCard
  const handleFileProcess = async () => {
    if (file) {
      setStep('preview');
    }
  };

  // Triggered when mapping select box is changed
  const handleMappingChange = (csvColName: string, newCrmField: string) => {
    setMappings((prev) =>
      prev.map((m) =>
        m.csvColumn === csvColName ? { ...m, crmField: newCrmField } : m
      )
    );
  };

  // Fetch final results from backend after completed
  const fetchResults = async (jobId: string) => {
    try {
      const res = await importerApi.getResults(jobId);
      if (res.success) {
        setImportedRecords(res.importedRecords);
        setSkippedRecords(res.skippedRecords);

        const totalConfidence = res.importedRecords.reduce((acc, curr) => acc + (curr.confidence || 0), 0);
        const avgConfidence = res.importedRecords.length > 0
          ? Math.round(totalConfidence / res.importedRecords.length)
          : 94;

        const duplicatesCount = res.skippedRecords.filter(r => (r.reason || '').toLowerCase().includes('duplicate')).length;
        const missingCount = res.skippedRecords.filter(r => (r.reason || '').toLowerCase().includes('missing')).length;

        setStats({
          imported: res.importedRecords.length,
          skipped: res.skippedRecords.length,
          duplicates: duplicatesCount,
          missingContact: missingCount,
          avgConfidence,
          avgTimeMs: 1500
        });
      }
      setStep('results');
    } catch (err) {
      console.error('Failed to fetch results', err);
      setErrorMessage('Failed to retrieve final import results.');
      setStep('preview');
    }
  };

  // Run import pipeline using Server-Sent Events
  const handleConfirmImport = async () => {
    if (!file) return;
    setStep('processing');
    setProgress(0);
    setSecondsLeft(8);
    setCurrentStage('Initiating connection...');

    try {
      let activeJobId = job?.id;

      // Robust check: if no backend job exists, or if it is a mock job, upload the file first!
      if (!activeJobId || activeJobId.startsWith('job_mock_')) {
        setCurrentStage('Uploading CSV to server...');
        const uploadRes = await importerApi.uploadCsv(file);
        if (uploadRes.success) {
          activeJobId = uploadRes.job.id;
          setJob(uploadRes.job);
        } else {
          throw new Error('Failed to upload CSV to server.');
        }
      }

      const activeMappings = mappings.filter((m) => m.crmField !== 'ignore');
      
      // Let's call executeImport. If it fails with "Job not found", let's re-upload and try again!
      try {
        await importerApi.executeImport(activeJobId, activeMappings);
      } catch (err: unknown) {
        const error = err as Error;
        if (error.message && error.message.toLowerCase().includes('not found')) {
          setCurrentStage('Re-syncing file with server...');
          const uploadRes = await importerApi.uploadCsv(file);
          if (uploadRes.success) {
            activeJobId = uploadRes.job.id;
            setJob(uploadRes.job);
            await importerApi.executeImport(activeJobId, activeMappings);
          } else {
            throw err;
          }
        } else {
          throw err;
        }
      }

      // Connect to Server-Sent Events stream for real-time progress updates
      const eventSource = new EventSource(`${BASE_URL}/progress/${activeJobId}`);

      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.connected) {
            return;
          }

          if (data.progress !== undefined) setProgress(data.progress);
          if (data.stage !== undefined) setCurrentStage(data.stage);
          if (data.estimatedTimeSeconds !== undefined) setSecondsLeft(data.estimatedTimeSeconds);

          if (data.status === 'completed') {
            eventSource.close();
            fetchResults(activeJobId);
          } else if (data.status === 'failed') {
            eventSource.close();
            setErrorMessage(data.error || 'Import execution failed in the background.');
            setStep('preview');
          }
        } catch (err) {
          console.error('Error parsing SSE event data', err);
        }
      };

      eventSource.onerror = (err) => {
        console.error('SSE connection error, closing event source...', err);
        eventSource.close();
        // Fallback: manually complete after some time
        setErrorMessage('Progress tracker disconnected. Retrieving results...');
        setTimeout(() => {
          fetchResults(activeJobId);
        }, 1500);
      };

    } catch (err: unknown) {
      console.error(err);
      const errMsg = err instanceof Error ? err.message : 'Execute import failed';
      setErrorMessage(errMsg);
      setStep('preview');
    }
  };

  // Resets import wizard to upload state
  const resetImporter = () => {
    setFile(null);
    setJob(null);
    setColumns([]);
    setPreviewRows([]);
    setMappings([]);
    setSuggestions([]);
    setImportedRecords([]);
    setSkippedRecords([]);
    setCsvStats({
      rowCount: 0,
      colCount: 0,
      missingCount: 0,
      headerCount: 0
    });
    setErrorMessage(null);
    setStep('upload');
  };

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Navbar />

      <div className="flex flex-1">
        <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />

        {/* Content Panel */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto max-w-[1400px]">
          
          {activeTab === 'import' && (
            <>
              {/* Header titles for current action */}
              {step !== 'results' && (
                <div className="mb-6">
                  <h1 className="text-xl md:text-2xl font-bold text-foreground">Import Leads via CSV</h1>
                  <p className="text-xs text-muted-foreground mt-1">
                    Upload any CSV and let AI intelligently map fields into CRM records.
                  </p>
                </div>
              )}

              {errorMessage && (
                <div className="mb-6 p-4 rounded-md border border-red-200 bg-red-50 text-red-700 dark:bg-red-950/20 dark:border-red-900/30 dark:text-red-400 text-xs flex items-center space-x-2">
                  <span>⚠️ {errorMessage}</span>
                </div>
              )}

              {/* 1. Upload Wizard */}
              {step === 'upload' && (
                <div className="mt-8">
                  <UploadCard
                    onFileSelect={handleFileSelect}
                    onProcess={handleFileProcess}
                    isProcessing={isParsing}
                  />
                </div>
              )}

              {/* 2. Preview & Mapping Screen */}
              {step === 'preview' && job && (
                <div className="space-y-8 animate-in fade-in duration-300">
                  
                  {/* File Info Row */}
                  <div className="bg-card border border-border rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center space-x-3.5">
                      <div className="p-2.5 bg-orange-50 dark:bg-orange-950/10 text-primary rounded-lg">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-foreground truncate max-w-sm">
                          {file?.name || job.filename}
                        </span>
                        <div className="flex flex-wrap gap-x-3 text-[10px] text-muted-foreground font-medium mt-0.5">
                          <span>Total Rows: <strong className="text-foreground">{csvStats.rowCount.toLocaleString()}</strong></span>
                          <span>Columns: <strong className="text-foreground">{columns.length}</strong></span>
                          <span>Uploaded: <strong className="text-foreground">{uploadTimeStr}</strong></span>
                          <span>File Size: <strong className="text-foreground">{fileSizeStr}</strong></span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Button variant="outline" size="sm" onClick={resetImporter}>
                        Remove File
                      </Button>
                      <Button variant="outline" size="sm" onClick={resetImporter}>
                        Upload Another
                      </Button>
                    </div>
                  </div>

                  {/* CSV Statistics */}
                  <div className="space-y-2">
                    <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                      CSV Statistics
                    </h2>
                    <CSVStats
                      rowCount={csvStats.rowCount}
                      colCount={csvStats.colCount}
                      missingCount={csvStats.missingCount}
                      headerCount={csvStats.headerCount}
                    />
                  </div>

                  {/* Table Preview */}
                  <div className="space-y-2">
                    <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                      Spreadsheet Preview
                    </h2>
                    <CSVPreviewTable
                      headers={columns.map((c) => c.name)}
                      rows={previewRows}
                      totalCount={csvStats.rowCount}
                      isLoading={isParsing}
                    />
                  </div>

                  {/* Column Mapping Section */}
                  <div className="space-y-4 pt-4 border-t border-border">
                    <div>
                      <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                        Map CSV Columns to CRM Fields
                      </h2>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Verify AI detected field matches. Modify column connections as needed before confirming ingestion.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {columns.map((col) => {
                        const currentMapped = mappings.find((m) => m.csvColumn === col.name)?.crmField || 'notes';
                        const suggestion = suggestions.find((s) => s.csvColumn === col.name);
                        
                        // User manually changed the mapping from AI suggestion
                        const isManualOverride = suggestion && suggestion.crmField !== currentMapped;
                        const confidenceVal = isManualOverride ? 100 : (suggestion?.confidence || 50);
                        const reasoningText = isManualOverride 
                          ? "Custom mapped by user override." 
                          : (suggestion?.reasoning || "Default mapping used.");

                        return (
                          <ColumnMappingCard
                            key={col.index}
                            csvColumn={col.name}
                            sampleValues={col.sampleValues}
                            suggestedField={currentMapped}
                            confidence={confidenceVal}
                            reasoning={reasoningText}
                            onMappingChange={(newField) => handleMappingChange(col.name, newField)}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* Action Footer */}
                  <div className="border-t border-border pt-6 flex justify-end">
                    <Button size="lg" className="px-8" onClick={handleConfirmImport}>
                      Confirm & Import
                    </Button>
                  </div>

                </div>
              )}

              {/* 3. Simulated Loading Screen */}
              {step === 'processing' && (
                <div className="mt-16 animate-in fade-in duration-300">
                  <ProgressTracker
                    progress={progress}
                    estimatedSecondsLeft={secondsLeft}
                    currentStage={currentStage}
                  />
                </div>
              )}

              {/* 4. Results Dashboard Screen */}
              {step === 'results' && (
                <div className="space-y-8 animate-in fade-in duration-300">
                  
                  {/* Success Notification Bar */}
                  <div className="p-4 bg-emerald-50 border border-emerald-200 dark:bg-emerald-950/15 dark:border-emerald-900/30 rounded-lg flex items-center justify-between flex-wrap gap-4">
                    <div className="flex items-center space-x-3">
                      <div className="p-1.5 bg-emerald-500 text-white rounded-full">
                        <CheckCircle className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="text-xs font-bold text-emerald-900 dark:text-emerald-400">
                          Import Process Completed Successfully
                        </h3>
                        <p className="text-[10px] text-emerald-700 dark:text-emerald-500">
                          Successfully ingested {stats.imported} new records in to your Lead database.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Button variant="outline" size="sm" className="bg-card hover:bg-secondary" onClick={resetImporter}>
                        <ArrowLeft className="h-3.5 w-3.5 mr-2" />
                        Back to Importer
                      </Button>
                      <Button size="sm" onClick={resetImporter}>
                        <RefreshCw className="h-3.5 w-3.5 mr-2" />
                        Import Another CSV
                      </Button>
                    </div>
                  </div>

                  {/* Summary Cards */}
                  <SummaryCards stats={stats} />

                  {/* Results Data Table */}
                  <div className="space-y-3">
                    <div>
                      <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                        Synced CRM Records
                      </h2>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Contacts currently created in LeadFlow system. Filter and search them.
                      </p>
                    </div>
                    <ResultsTable data={importedRecords} suggestions={suggestions} />
                  </div>

                  {/* Skipped Accordion */}
                  <div className="pt-2">
                    <SkippedRecords records={skippedRecords} />
                  </div>

                </div>
              )}
            </>
          )}

          {activeTab === 'dashboard' && (() => {
            const uniqueSources = new Set(importedRecords.map(r => r.data_source || 'CSV Upload').filter(Boolean));
            const totalLeads = importedRecords.length;
            const activeSources = totalLeads > 0 ? uniqueSources.size : 0;
            const avgMatches = totalLeads > 0 ? `${stats.avgConfidence}%` : '0%';
            const speed = totalLeads > 0 ? `${(stats.avgTimeMs / 1000).toFixed(2)}s` : '0.00s';

            return (
              <div className="space-y-6">
                <div>
                  <h1 className="text-xl md:text-2xl font-bold text-foreground">Dashboard</h1>
                  <p className="text-xs text-muted-foreground mt-1">
                    Overview of your CRM sales pipeline, activities, and data performance.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-card border border-border rounded-lg p-4 space-y-1">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">Total Leads</span>
                    <div className="text-2xl font-bold text-foreground">{totalLeads.toLocaleString()}</div>
                    <span className="text-[10px] text-muted-foreground font-medium">
                      {totalLeads > 0 ? 'Active session records' : 'No records imported'}
                    </span>
                  </div>
                  <div className="bg-card border border-border rounded-lg p-4 space-y-1">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">Active Sources</span>
                    <div className="text-2xl font-bold text-foreground">{activeSources}</div>
                    <span className="text-[10px] text-muted-foreground font-medium">
                      {activeSources > 0 ? 'Ingestion channels active' : 'No sources connected'}
                    </span>
                  </div>
                  <div className="bg-card border border-border rounded-lg p-4 space-y-1">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">AI Mapping Matches</span>
                    <div className="text-2xl font-bold text-foreground">{avgMatches}</div>
                    <span className="text-[10px] text-muted-foreground font-medium">
                      Average confidence score
                    </span>
                  </div>
                  <div className="bg-card border border-border rounded-lg p-4 space-y-1">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">Processing Speed</span>
                    <div className="text-2xl font-bold text-foreground">{speed}</div>
                    <span className="text-[10px] text-muted-foreground font-medium">
                      Pipeline execution time
                    </span>
                  </div>
                </div>

                {/* Dashboard Interactive Graphs */}
                <DashboardCharts data={importedRecords} />

                <div className="bg-card border border-border rounded-lg p-4 space-y-4">
                  <div>
                    <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">Recent Lead Activities</h3>
                    <p className="text-[10px] text-muted-foreground mt-0.5">Leads ingested into the system recently.</p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-secondary/40 border-b border-border">
                          <th className="p-3 font-semibold text-foreground">Lead Name</th>
                          <th className="p-3 font-semibold text-foreground">Email</th>
                          <th className="p-3 font-semibold text-foreground">Source</th>
                          <th className="p-3 font-semibold text-foreground">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {importedRecords.length > 0 ? (
                          importedRecords.slice(0, 5).map((lead, idx) => {
                            const statusLabel = lead.crm_status || lead.status || 'GOOD_LEAD_FOLLOW_UP';
                            
                            // Map status strings to readable status labels and badge color schemes
                            let statusText = 'Good Lead';
                            let badgeStyle = 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900/30';
                            
                            if (statusLabel === 'SALE_DONE') {
                              statusText = 'Sale Done';
                              badgeStyle = 'bg-blue-50 text-blue-700 border-blue-100 dark:bg-blue-950/20 dark:text-blue-400 dark:border-blue-900/30';
                            } else if (statusLabel === 'DID_NOT_CONNECT') {
                              statusText = 'No Connect';
                              badgeStyle = 'bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/30';
                            } else if (statusLabel === 'BAD_LEAD') {
                              statusText = 'Bad Lead';
                              badgeStyle = 'bg-red-50 text-red-700 border-red-100 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900/30';
                            }

                            return (
                              <tr key={lead.id || idx} className="border-b border-border/50 hover:bg-secondary/5">
                                <td className="p-3 font-semibold text-foreground">{lead.name || 'Unnamed Lead'}</td>
                                <td className="p-3 text-muted-foreground">{lead.email || 'N/A'}</td>
                                <td className="p-3 text-muted-foreground">{lead.data_source || 'CSV Upload'}</td>
                                <td className="p-3">
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-medium border ${badgeStyle}`}>
                                    {statusText}
                                  </span>
                                </td>
                              </tr>
                            );
                          })
                        ) : (
                          <tr>
                            <td colSpan={4} className="p-8 text-center text-muted-foreground text-xs">
                              No recent activities. Upload a CSV spreadsheet to ingest leads.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })()}

          {activeTab === 'sources' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-xl md:text-2xl font-bold text-foreground">Lead Sources</h1>
                <p className="text-xs text-muted-foreground mt-1">
                  Manage the ingestion channels feeding your lead pipeline.
                </p>
              </div>

              <div className="bg-card border border-border rounded-lg p-4 space-y-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-secondary/40 border-b border-border">
                        <th className="p-3 font-semibold text-foreground">Source Name</th>
                        <th className="p-3 font-semibold text-foreground">Inflow Count</th>
                        <th className="p-3 font-semibold text-foreground">Confidence Avg</th>
                        <th className="p-3 font-semibold text-foreground">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-border/50">
                        <td className="p-3 font-semibold text-foreground">Google Ads</td>
                        <td className="p-3 text-muted-foreground">5,240 leads</td>
                        <td className="p-3 text-emerald-600 font-semibold">94%</td>
                        <td className="p-3"><span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded text-[10px] font-medium border border-emerald-100">Active</span></td>
                      </tr>
                      <tr className="border-b border-border/50 bg-secondary/5">
                        <td className="p-3 font-semibold text-foreground">Facebook Leads</td>
                        <td className="p-3 text-muted-foreground">3,890 leads</td>
                        <td className="p-3 text-emerald-600 font-semibold">89%</td>
                        <td className="p-3"><span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded text-[10px] font-medium border border-emerald-100">Active</span></td>
                      </tr>
                      <tr className="border-b border-border/50">
                        <td className="p-3 font-semibold text-foreground">CSV Importer</td>
                        <td className="p-3 text-muted-foreground">2,840 leads</td>
                        <td className="p-3 text-emerald-600 font-semibold">92%</td>
                        <td className="p-3"><span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded text-[10px] font-medium border border-emerald-100">Active</span></td>
                      </tr>
                      <tr>
                        <td className="p-3 font-semibold text-foreground">Website Form</td>
                        <td className="p-3 text-muted-foreground">870 leads</td>
                        <td className="p-3 text-emerald-600 font-semibold">96%</td>
                        <td className="p-3"><span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded text-[10px] font-medium border border-emerald-100">Active</span></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'leads' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-xl md:text-2xl font-bold text-foreground">Imported Leads</h1>
                <p className="text-xs text-muted-foreground mt-1">
                  Manage and search contacts processed through the CSV importer pipeline.
                </p>
              </div>

              {importedRecords.length > 0 ? (
                <ResultsTable data={importedRecords} suggestions={suggestions} />
              ) : (
                <div className="bg-card border border-border border-dashed rounded-lg p-12 text-center flex flex-col items-center justify-center space-y-4">
                  <div className="p-3 bg-secondary rounded-full">
                    <FileSpreadsheet className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-foreground">No leads imported yet</h3>
                    <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                      Upload a spreadsheet in the CSV Importer tab to extract and review leads here.
                    </p>
                  </div>
                  <Button onClick={() => setActiveTab('import')} className="h-9 px-4 font-semibold text-xs">
                    Start New CSV Import
                  </Button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'history' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-xl md:text-2xl font-bold text-foreground">Import History</h1>
                <p className="text-xs text-muted-foreground mt-1">
                  Log of past ingestion files and mapping actions.
                </p>
              </div>

              <div className="bg-card border border-border rounded-lg p-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-secondary/40 border-b border-border">
                        <th className="p-3 font-semibold text-foreground">File Name</th>
                        <th className="p-3 font-semibold text-foreground">Import Count</th>
                        <th className="p-3 font-semibold text-foreground">Date Ingested</th>
                        <th className="p-3 font-semibold text-foreground">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-border/50">
                        <td className="p-3 font-semibold text-foreground">marketing_list_july_2026.csv</td>
                        <td className="p-3 text-muted-foreground">240 leads</td>
                        <td className="p-3 text-muted-foreground">July 07, 2026</td>
                        <td className="p-3"><span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded text-[10px] font-medium border border-emerald-100">Completed</span></td>
                      </tr>
                      <tr className="border-b border-border/50 bg-secondary/5">
                        <td className="p-3 font-semibold text-foreground">salesforce_export_q2.csv</td>
                        <td className="p-3 text-muted-foreground">1,250 leads</td>
                        <td className="p-3 text-muted-foreground">June 28, 2026</td>
                        <td className="p-3"><span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded text-[10px] font-medium border border-emerald-100">Completed</span></td>
                      </tr>
                      <tr>
                        <td className="p-3 font-semibold text-foreground">attio_backup_june.csv</td>
                        <td className="p-3 text-muted-foreground">420 leads</td>
                        <td className="p-3 text-muted-foreground">June 15, 2026</td>
                        <td className="p-3"><span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded text-[10px] font-medium border border-emerald-100">Completed</span></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-xl md:text-2xl font-bold text-foreground">CRM Importer Settings</h1>
                <p className="text-xs text-muted-foreground mt-1">
                  Adjust standard fields, API keys, and validation thresholds.
                </p>
              </div>

              <div className="bg-card border border-border rounded-lg p-6 space-y-6">
                
                {/* Profile Customization Section */}
                <div className="space-y-4 pb-6 border-b border-border">
                  <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">User Profile Customization</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
                    <div className="space-y-1">
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase">Full Name</label>
                      <input
                        type="text"
                        value={profile.name}
                        onChange={(e) => setProfile(prev => ({ ...prev, name: e.target.value }))}
                        className="w-full h-9 rounded-md bg-secondary border border-border px-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase">Email Address</label>
                      <input
                        type="email"
                        value={profile.email}
                        onChange={(e) => setProfile(prev => ({ ...prev, email: e.target.value }))}
                        className="w-full h-9 rounded-md bg-secondary border border-border px-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <label className="text-[10px] font-semibold text-muted-foreground uppercase">Role / Job Title</label>
                      <input
                        type="text"
                        value={profile.role}
                        onChange={(e) => setProfile(prev => ({ ...prev, role: e.target.value }))}
                        className="w-full h-9 rounded-md bg-secondary border border-border px-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">AI Provider Setup</h3>
                  <div className="grid grid-cols-1 gap-3">
                    <label className="text-[10px] font-semibold text-muted-foreground uppercase">Google Gemini API Key</label>
                    <input
                      type="password"
                      placeholder="••••••••••••••••••••••••••••"
                      className="max-w-md h-9 rounded-md bg-secondary border border-border px-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                    />
                    <p className="text-[10px] text-muted-foreground">Gemini API is used for schema mapping detection and record extraction.</p>
                  </div>
                </div>

                <div className="border-t border-border pt-6 space-y-4">
                  <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">Duplicate Leads Ingestion Policy</h3>
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <input type="radio" id="skip" name="dup" defaultChecked className="h-4 w-4 text-primary focus:ring-ring" />
                      <label htmlFor="skip" className="text-xs text-foreground font-medium">Skip duplicate leads (Deduplicate at import-level)</label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input type="radio" id="allow" name="dup" className="h-4 w-4 text-primary focus:ring-ring" />
                      <label htmlFor="allow" className="text-xs text-foreground font-medium">Allow duplicate leads</label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input type="radio" id="overwrite" name="dup" className="h-4 w-4 text-primary focus:ring-ring" />
                      <label htmlFor="overwrite" className="text-xs text-foreground font-medium">Overwrite existing duplicate entries</label>
                    </div>
                  </div>
                </div>

                <div className="border-t border-border pt-6 flex justify-end">
                  <Button className="h-9 px-4 font-semibold text-xs">Save Settings</Button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'help' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-xl md:text-2xl font-bold text-foreground">Help & Documentation</h1>
                <p className="text-xs text-muted-foreground mt-1">
                  Learn how to prepare spreadsheets and utilize the AI mapping engine.
                </p>
              </div>

              <div className="bg-card border border-border rounded-lg p-6 space-y-6 max-w-3xl">
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">CSV Preparation Guidelines</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    For optimal performance, make sure your CSV contains clean table columns. Standard field names like <code>Name</code>, <code>Email</code>, <code>Phone</code>, <code>Company</code>, or <code>Source</code> will match with higher confidence.
                  </p>
                  <ul className="list-disc pl-5 text-xs text-muted-foreground space-y-1">
                    <li>Required fields: Every contact must contain at least an Email address or a Mobile Number.</li>
                    <li>Files up to 10MB in size are allowed.</li>
                    <li>Ensure commas or quotes are formatted properly.</li>
                  </ul>
                </div>

                <div className="border-t border-border pt-6 space-y-3">
                  <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">How AI Mapping Works</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Our AI Schema Detection parses your CSV column names and first few sample cells to identify similarity matches with standard CRM fields, suggesting the correct connections and providing a confidence rating. You can override suggestions using the dropdown menu.
                  </p>
                </div>
              </div>
            </div>
          )}

        </main>
      </div>
    </div>
  );
}
