
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ProcessingJob } from '@/api/entities';
import { AnalysisAnnotation } from '@/api/entities';
import { AnalysisReport } from '@/api/entities';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  BarChart2, Loader2, FileSpreadsheet, Wand2, Download,
  AlertCircle, CheckCircle, ArrowRight, Clock, Users,
  ExternalLink, RefreshCw, Info, Sparkles, TrendingUp,
  FileJson, Send, Eye
} from 'lucide-react';
import { createPageUrl } from '@/utils';
import { toast } from 'sonner';
import { createGoogleSheet } from '@/api/functions';
import { importFromGoogleSheet } from '@/api/functions';
import { processErrorAnalysis } from '@/api/functions';
import ExportDialog from '../components/analysis/ExportDialog';
import PostExamplesDialog from '../components/analysis/PostExamplesDialog';
import { getUserPreferences } from '@/components/shared/userPreferences';
import InfoTooltip from '@/components/shared/InfoTooltip';

const WORKFLOW_STEPS = [
  { id: 1, label: 'Export to Sheets', icon: FileSpreadsheet, description: 'Create annotated Google Sheet' },
  { id: 2, label: 'Team Annotates', icon: Users, description: 'Collaborators review errors' },
  { id: 3, label: 'Import Results', icon: RefreshCw, description: 'Sync annotations back' },
  { id: 4, label: 'AI Analysis', icon: Wand2, description: 'Generate insights' }
];

export default function DataAnalysis() {
  const navigate = useNavigate();
  const location = useLocation();
  const prefs = getUserPreferences();

  const [job, setJob] = useState(null);
  const [analysisData, setAnalysisData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState(null);

  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [currentSheetId, setCurrentSheetId] = useState(null);
  const [currentSheetUrl, setCurrentSheetUrl] = useState(null);
  const [sheetCreatedAt, setSheetCreatedAt] = useState(null);
  const [importProgress, setImportProgress] = useState(0);

  const [report, setReport] = useState(null);
  const [examplesDialog, setExamplesDialog] = useState({ open: false, examples: [], errorType: '' });

  const [currentWorkflowStep, setCurrentWorkflowStep] = useState(1);
  const [annotationProgress, setAnnotationProgress] = useState({ total: 0, annotated: 0 });

  // Option to save report to history
  const [saveReportToHistory, setSaveReportToHistory] = useState(true);

  // Auto-detect workflow step based on state
  useEffect(() => {
    if (report) {
      setCurrentWorkflowStep(4);
    } else if (analysisData?.annotations && Object.keys(analysisData.annotations).length > 0) {
      setCurrentWorkflowStep(4);
    } else if (currentSheetUrl) {
      const checkProgress = async () => {
        if (!job?.id) return;

        try {
          const annotations = await AnalysisAnnotation.filter({
            config_name: job.filename
          });

          const totalErrors = analysisData?.summary?.total_errors || 0;
          setAnnotationProgress({
            total: totalErrors,
            annotated: annotations.length
          });
        } catch (err) {
          console.error('Failed to check annotation progress:', err);
        }
      };
      checkProgress();
      setCurrentWorkflowStep(3);
    } else if (analysisData) {
      setCurrentWorkflowStep(1);
    }
  }, [analysisData, currentSheetUrl, report, job]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams(location.search);
        const jobId = params.get('jobId');

        if (!jobId) {
          console.warn('No jobId provided in URL parameters');
          setLoading(false);
          return;
        }

        const fetchedJob = await ProcessingJob.get(jobId);
        setJob(fetchedJob);

        if (fetchedJob.analysis_data_url) {
          const response = await fetch(fetchedJob.analysis_data_url);
          const data = await response.json();
          setAnalysisData(data);

          const existingSheetId = localStorage.getItem(`analysis_sheet_${jobId}`);
          const existingSheetUrl = localStorage.getItem(`analysis_sheet_url_${jobId}`);
          const sheetTimestamp = localStorage.getItem(`analysis_sheet_timestamp_${jobId}`);

          if (existingSheetId && existingSheetUrl) {
            setCurrentSheetId(existingSheetId);
            setCurrentSheetUrl(existingSheetUrl);
            setSheetCreatedAt(sheetTimestamp ? new Date(sheetTimestamp) : null);
          }

          const reports = await AnalysisReport.filter({ job_id: jobId });
          if (reports && reports.length > 0) {
            setReport(reports[0]);
          }
        } else {
          console.warn('Job found but no analysis_data_url:', fetchedJob);
          setError('This job does not have error analysis data. Please process the file again.');
        }
      } catch (err) {
        console.error('Failed to load analysis data:', err);
        setError(`Failed to load analysis data: ${err.message}`);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [location.search]);

  const handleQuickExport = async () => {
    if (!job || !analysisData) return;

    setExporting(true);
    setError(null);

    try {
      const folderId = prefs.googleFolderId;

      if (!folderId) {
        toast.error('Please set your Google Drive Folder ID in Settings first');
        navigate(createPageUrl('Settings'));
        setExporting(false);
        return;
      }

      toast.info('Creating Google Sheet...');

      const result = await createGoogleSheet({
        jobId: job.id,
        folderId: folderId,
        includeFPInTrain: true,
        includeFNInTrain: true,
        includeTestErrors: true
      });

      if (!result.data.success) {
        throw new Error(result.data.error || 'Failed to create Google Sheet');
      }

      localStorage.setItem(`analysis_sheet_${job.id}`, result.data.spreadsheetId);
      localStorage.setItem(`analysis_sheet_url_${job.id}`, result.data.spreadsheetUrl);
      localStorage.setItem(`analysis_sheet_timestamp_${job.id}`, new Date().toISOString());

      setCurrentSheetId(result.data.spreadsheetId);
      setCurrentSheetUrl(result.data.spreadsheetUrl);
      setSheetCreatedAt(new Date());
      setCurrentWorkflowStep(2);

      toast.success('Google Sheet created! Opening in new tab...');
      window.open(result.data.spreadsheetUrl, '_blank');
    } catch (err) {
      console.error('Export failed:', err);
      setError(`Export failed: ${err.message}`);
      toast.error(`Export failed: ${err.message}`);
    } finally {
      setExporting(false);
    }
  };

  const handleSmartImport = async () => {
    if (!job || !currentSheetId) return;

    setImporting(true);
    setError(null);
    setImportProgress(0);

    try {
      toast.info('Syncing annotations from Google Sheet...');
      setImportProgress(20);

      const result = await importFromGoogleSheet({
        jobId: job.id,
        spreadsheetId: currentSheetId,
        configName: job.filename
      });

      setImportProgress(60);

      if (!result.data.success) {
        throw new Error(result.data.error || 'Failed to import annotations');
      }

      setImportProgress(80);

      const updatedAnnotations = await AnalysisAnnotation.filter({
        config_name: job.filename
      });

      setAnalysisData(prev => ({
        ...prev,
        annotations: updatedAnnotations.reduce((acc, ann) => {
          const key = `${ann.dataset_key}_${ann.row_id}`;
          acc[key] = ann;
          return acc;
        }, {})
      }));

      setImportProgress(100);
      setCurrentWorkflowStep(4);

      toast.success(`Imported ${result.data.importedCount} annotations successfully!`);
    } catch (err) {
      console.error('Import failed:', err);
      setError(`Import failed: ${err.message}`);
      toast.error(`Import failed: ${err.message}`);
    } finally {
      setImporting(false);
      setTimeout(() => setImportProgress(0), 2000);
    }
  };

  const handleGenerateInsights = async () => {
    if (!job || !analysisData) return;

    setAnalyzing(true);
    setError(null);

    try {
      toast.info('AI is analyzing error patterns...');

      const result = await processErrorAnalysis({
        jobId: job.id,
        spreadsheetId: currentSheetId || undefined
      });

      if (!result.data.success) {
        throw new Error(result.data.error || 'Failed to generate insights');
      }

      // Only save report if saveReportToHistory is true
      if (saveReportToHistory) {
        const savedReport = await AnalysisReport.create({
          name: job.filename,
          summary: result.data.analysis.summary,
          error_patterns: result.data.analysis.error_patterns,
          recommendations: result.data.analysis.recommendations,
          job_id: job.id,
          source_spreadsheet_id: currentSheetId
        });

        setReport(savedReport);
        toast.success('AI insights generated and saved successfully!');
      } else {
        // Create temporary report object without saving to DB
        const tempReport = {
          // Use a temporary ID to differentiate from saved reports
          id: 'temp-' + Date.now(),
          name: job.filename,
          summary: result.data.analysis.summary,
          error_patterns: result.data.analysis.error_patterns,
          recommendations: result.data.analysis.recommendations,
          job_id: job.id, // Still link to job for context, but won't be queryable later
          source_spreadsheet_id: currentSheetId,
          created_date: new Date().toISOString() // Add a timestamp for consistency
        };

        setReport(tempReport);
        toast.success('AI insights generated (not saved to history)!');
      }
    } catch (err) {
      console.error('Analysis failed:', err);
      setError(`Analysis failed: ${err.message}`);
      toast.error(`Analysis failed: ${err.message}`);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleViewExamples = (errorType, examples) => {
    setExamplesDialog({
      open: true,
      examples: examples || [],
      errorType: errorType
    });
  };

  const getWorkflowStepStatus = (stepId) => {
    if (stepId < currentWorkflowStep) return 'completed';
    if (stepId === currentWorkflowStep) return 'active';
    return 'pending';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-slate-600">Loading analysis data...</p>
        </div>
      </div>
    );
  }

  if (error && !job) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-4xl mx-auto pt-16">
          <Card className="border-dashed border-2 border-red-300">
            <CardContent className="py-16 text-center">
              <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-red-900 mb-2">Error Loading Analysis</h3>
              <p className="text-red-600 mb-6">{error}</p>
              <Button onClick={() => navigate(createPageUrl('DataProcessor'))}>
                Go to Data Processor
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!job || !analysisData) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-4xl mx-auto pt-16">
          <Card className="border-dashed border-2 border-slate-300">
            <CardContent className="py-16 text-center">
              <AlertCircle className="w-16 h-16 text-slate-400 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-slate-900 mb-2">No Analysis Data Available</h3>
              <p className="text-slate-600 mb-6">
                Process a file with bad results (&lt;90% F1) to start error analysis.
              </p>
              <Button onClick={() => navigate(createPageUrl('DataProcessor'))}>
                Go to Data Processor
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6 md:space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pt-4 md:pt-8">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                <BarChart2 className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-2xl md:text-3xl font-bold text-slate-900">Error Analysis Workbench</h1>
              <InfoTooltip
                content="This is your AI improvement lab. When F1 scores are below threshold, use this workflow to: 1) Export errors to Google Sheets, 2) Have your team annotate error patterns, 3) Import their insights, 4) Get AI-powered recommendations. This systematic approach helps you find and fix the root causes of AI mistakes."
              />
            </div>
            <p className="text-slate-600 mt-2 text-sm md:text-base">
              Systematic error analysis with team collaboration and AI insights
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => navigate(createPageUrl('Dashboard'))}
            className="gap-2"
          >
            <ArrowRight className="w-4 h-4 rotate-180" />
            Back to Dashboard
          </Button>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Workflow Steps Indicator & Save Report Option (Moved here) */}
        {!loading && !error && job && analysisData && (
          <>
            <Card className="shadow-md border-0 bg-gradient-to-br from-blue-50 to-indigo-50">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    Analysis Workflow
                    <InfoTooltip
                      content="Follow this 4-step process: Step 1) Export your error data to a Google Sheet with dedicated tabs for different error types. Step 2) Your team reviews and annotates errors (usually takes 15-30 minutes). Step 3) Import those annotations back into the system. Step 4) AI analyzes patterns and generates specific improvement recommendations. Each step builds on the previous one."
                    />
                  </h2>
                  <Badge className="bg-blue-600 text-white">
                    Step {currentWorkflowStep} of 4
                  </Badge>
                </div>

                <div className="grid md:grid-cols-4 gap-4">
                  {WORKFLOW_STEPS.map((step, index) => {
                    const status = getWorkflowStepStatus(step.id);
                    const StepIcon = step.icon;

                    return (
                      <div key={step.id} className="relative">
                        <div className={`
                          p-4 rounded-xl transition-all duration-300
                          ${status === 'completed' ? 'bg-green-100 border-2 border-green-300' : ''}
                          ${status === 'active' ? 'bg-white border-2 border-blue-400 shadow-lg' : ''}
                          ${status === 'pending' ? 'bg-white border-2 border-slate-200 opacity-60' : ''}
                        `}>
                          <div className="flex items-center gap-3 mb-2">
                            <div className={`
                              w-10 h-10 rounded-lg flex items-center justify-center
                              ${status === 'completed' ? 'bg-green-500' : ''}
                              ${status === 'active' ? 'bg-blue-500' : ''}
                              ${status === 'pending' ? 'bg-slate-300' : ''}
                            `}>
                              {status === 'completed' ? (
                                <CheckCircle className="w-5 h-5 text-white" />
                              ) : (
                                <StepIcon className="w-5 h-5 text-white" />
                              )}
                            </div>
                            <div className="flex-1">
                              <div className={`text-xs font-semibold ${
                                status === 'active' ? 'text-blue-700' :
                                status === 'completed' ? 'text-green-700' :
                                'text-slate-500'
                              }`}>
                                Step {step.id}
                              </div>
                              <div className={`text-sm font-bold ${
                                status === 'active' ? 'text-slate-900' :
                                status === 'completed' ? 'text-green-900' :
                                'text-slate-600'
                              }`}>
                                {step.label}
                              </div>
                            </div>
                          </div>
                          <p className="text-xs text-slate-600">{step.description}</p>
                        </div>

                        {index < WORKFLOW_STEPS.length - 1 && (
                          <div className="hidden md:block absolute top-1/2 -right-2 transform -translate-y-1/2 z-10">
                            <ArrowRight className={`w-4 h-4 ${
                              status === 'completed' ? 'text-green-500' : 'text-slate-300'
                            }`} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {currentWorkflowStep === 3 && annotationProgress.total > 0 && (
                  <div className="mt-4 p-4 bg-white rounded-lg border-2 border-blue-200">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-slate-700">
                        Annotation Progress
                      </span>
                      <span className="text-sm text-slate-600">
                        {annotationProgress.annotated} / {annotationProgress.total} errors reviewed
                      </span>
                    </div>
                    <Progress
                      value={(annotationProgress.annotational / annotationProgress.total) * 100}
                      className="h-2"
                    />
                  </div>
                )}

                {/* Save Report Option */}
                <div className="mt-6 pt-6 border-t border-blue-200">
                  <Card className="shadow-sm border-slate-200">
                    <CardContent className="p-4">
                      <div className="flex items-center space-x-3">
                        <Checkbox
                          id="save-report"
                          checked={saveReportToHistory}
                          onCheckedChange={setSaveReportToHistory}
                        />
                        <div className="flex-1">
                          <Label
                            htmlFor="save-report"
                            className="text-sm font-semibold text-slate-700 cursor-pointer flex items-center gap-2"
                          >
                            Save report to Analysis History
                            <InfoTooltip
                              content="Save analysis report for later access and comparison. Disable for quick experiments. Google Sheet is always created."
                            />
                          </Label>
                          <p className="text-xs text-slate-500 mt-1">
                            {saveReportToHistory
                              ? "Report will be saved to Analysis History"
                              : "Report will not be saved (sheet will still be created)"
                            }
                          </p>
                        </div>
                        <Badge variant={saveReportToHistory ? "default" : "outline"}>
                          {saveReportToHistory ? "Saving" : "Not Saving"}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </CardContent>
            </Card>

            {/* Step 1: Export */}
            {currentWorkflowStep === 1 && (
              <Card className="border-2 border-blue-200 shadow-lg">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <FileSpreadsheet className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <CardTitle>Step 1: Export to Google Sheets</CardTitle>
                      <CardDescription>
                        Create an annotated spreadsheet for team collaboration
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
                      <Info className="w-4 h-4" />
                      What happens when you export:
                    </h4>
                    <ul className="space-y-1 text-sm text-blue-800">
                      <li className="flex items-start gap-2">
                        <CheckCircle className="w-4 h-4 mt-0.5 text-blue-600 flex-shrink-0" />
                        <span>Creates a new Google Sheet in your specified folder</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle className="w-4 h-4 mt-0.5 text-blue-600 flex-shrink-0" />
                        <span>Includes an "Instructions" tab with annotation guidelines</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle className="w-4 h-4 mt-0.5 text-blue-600 flex-shrink-0" />
                        <span>Adds error categories dropdown for consistent classification</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle className="w-4 h-4 mt-0.5 text-blue-600 flex-shrink-0" />
                        <span>Automatically links back to DataFlow for easy import</span>
                      </li>
                    </ul>
                  </div>

                  <div className="flex gap-3">
                    <Button
                      onClick={handleQuickExport}
                      disabled={exporting}
                      size="lg"
                      className="flex-1 bg-blue-600 hover:bg-blue-700"
                    >
                      {exporting ? (
                        <>
                          <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                          Creating Sheet...
                        </>
                      ) : (
                        <>
                          <FileSpreadsheet className="w-5 h-5 mr-2" />
                          Create Google Sheet
                        </>
                      )}
                    </Button>

                    <Button
                      variant="outline"
                      onClick={() => setExportDialogOpen(true)}
                    >
                      Advanced Options
                    </Button>
                  </div>

                  {!prefs.googleFolderId && (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                      <p className="text-xs text-amber-800 flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                        <span>
                          <strong>Tip:</strong> Set your default Google Drive folder in Settings to skip entering it each time!
                        </span>
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Step 2: Team Annotation (Passive) */}
            {currentWorkflowStep === 2 && currentSheetUrl && (
              <Card className="border-2 border-green-200 shadow-lg">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                      <Users className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <CardTitle>Step 2: Team Annotation in Progress</CardTitle>
                      <CardDescription>
                        Share the sheet with your team and let them classify errors
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <div className="flex items-start gap-3 mb-3">
                      <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-semibold text-green-900 mb-1">
                          Google Sheet Created Successfully!
                        </h4>
                        <p className="text-sm text-green-800">
                          Created {sheetCreatedAt && new Date(sheetCreatedAt).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <Button
                      variant="outline"
                      className="w-full"
                      asChild
                    >
                      <a href={currentSheetUrl} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="w-4 h-4 mr-2" />
                        Open Google Sheet
                      </a>
                    </Button>
                  </div>

                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
                      <Info className="w-4 h-4" />
                      What your team should do:
                    </h4>
                    <ol className="space-y-2 text-sm text-blue-800 list-decimal list-inside">
                      <li>Review each error in the spreadsheet tabs</li>
                      <li>Select error category from the dropdown (Model Error / Annotation Error / Ambiguous)</li>
                      <li>Add comments explaining why the error occurred</li>
                      <li>Optional: Add error classifications for pattern grouping</li>
                    </ol>
                  </div>

                  <div className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-slate-400" />
                    <p className="text-sm text-slate-600">
                      When your team finishes annotating, come back and click "Import Annotations"
                    </p>
                  </div>

                  <Button
                    onClick={() => setCurrentWorkflowStep(3)}
                    variant="outline"
                    className="w-full"
                  >
                    My Team is Done Annotating →
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Step 3: Import */}
            {currentWorkflowStep === 3 && currentSheetUrl && (
              <Card className="border-2 border-purple-200 shadow-lg">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                      <RefreshCw className="w-5 h-5 text-purple-600" />
                    </div>
                    <div>
                      <CardTitle>Step 3: Import Annotations</CardTitle>
                      <CardDescription>
                        Sync your team's annotations back to DataFlow
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                    <p className="text-sm text-purple-800 mb-3">
                      This will import all error classifications and comments from your Google Sheet.
                    </p>
                    <Button
                      variant="outline"
                      className="w-full mb-2"
                      asChild
                    >
                      <a href={currentSheetUrl} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="w-4 h-4 mr-2" />
                        Review Sheet Before Import
                      </a>
                    </Button>
                  </div>

                  {importing && importProgress > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-slate-700">
                          Importing annotations...
                        </span>
                        <span className="text-sm text-slate-600">{importProgress}%</span>
                      </div>
                      <Progress value={importProgress} className="h-2" />
                    </div>
                  )}

                  <Button
                    onClick={handleSmartImport}
                    disabled={importing}
                    size="lg"
                    className="w-full bg-purple-600 hover:bg-purple-700"
                  >
                    {importing ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Importing Annotations...
                      </>
                    ) : (
                      <>
                        <RefreshCw className="w-5 h-5 mr-2" />
                        Import Annotations from Sheet
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Step 4: AI Analysis */}
            {currentWorkflowStep === 4 && !report && (
              <Card className="border-2 border-indigo-200 shadow-lg">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center">
                      <Wand2 className="w-5 h-5 text-indigo-600" />
                    </div>
                    <div>
                      <CardTitle>Step 4: Generate AI Insights</CardTitle>
                      <CardDescription>
                        Get actionable recommendations powered by AI
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
                    <h4 className="font-semibold text-indigo-900 mb-2 flex items-center gap-2">
                      <Sparkles className="w-4 h-4" />
                      AI will analyze:
                    </h4>
                    <ul className="space-y-1 text-sm text-indigo-800">
                      <li className="flex items-start gap-2">
                        <CheckCircle className="w-4 h-4 mt-0.5 text-indigo-600 flex-shrink-0" />
                        <span>Common error patterns and their root causes</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle className="w-4 h-4 mt-0.5 text-indigo-600 flex-shrink-0" />
                        <span>Distribution of error types (Model vs Annotation vs Ambiguous)</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle className="w-4 h-4 mt-0.5 text-indigo-600 flex-shrink-0" />
                        <span>Specific prompt improvements to reduce errors</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <CheckCircle className="w-4 h-4 mt-0.5 text-indigo-600 flex-shrink-0" />
                        <span>Data quality issues that need attention</span>
                      </li>
                    </ul>
                  </div>

                  <Button
                    onClick={handleGenerateInsights}
                    disabled={analyzing}
                    size="lg"
                    className="w-full bg-indigo-600 hover:bg-indigo-700"
                  >
                    {analyzing ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Analyzing Errors...
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-5 h-5 mr-2" />
                        Generate AI Insights
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* AI Report Display */}
            {report && (
              <Card className="border-2 border-green-200 shadow-xl">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                        <Sparkles className="w-5 h-5 text-green-600" />
                      </div>
                      <div>
                        <CardTitle>AI Analysis Complete!</CardTitle>
                        <CardDescription>Actionable insights and recommendations</CardDescription>
                      </div>
                    </div>
                    <Badge className="bg-green-100 text-green-800 border-green-200">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      Analysis Complete
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Executive Summary */}
                  <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-xl p-6">
                    <h3 className="text-lg font-semibold text-blue-900 mb-3 flex items-center gap-2">
                      <TrendingUp className="w-5 h-5" />
                      Executive Summary
                    </h3>
                    <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {report.summary}
                    </p>
                  </div>

                  {/* Error Patterns */}
                  {report.error_patterns && report.error_patterns.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                        <BarChart2 className="w-5 h-5 text-orange-600" />
                        Common Error Patterns
                      </h3>
                      <div className="space-y-3">
                        {report.error_patterns.map((pattern, idx) => (
                          <Card key={idx} className="border-l-4 border-l-orange-400">
                            <CardContent className="p-4">
                              <div className="flex items-start justify-between mb-2">
                                <div className="flex items-center gap-3">
                                  <Badge className="bg-orange-100 text-orange-800 border-orange-200">
                                    {pattern.error_category}
                                  </Badge>
                                  <h4 className="font-semibold text-slate-900">{pattern.error_type}</h4>
                                </div>
                                <div className="text-right">
                                  <div className="text-lg font-bold text-orange-600">{pattern.count}</div>
                                  <div className="text-xs text-slate-500">{pattern.share_of_errors}% of errors</div>
                                </div>
                              </div>
                              <p className="text-sm text-slate-700 mb-2">
                                <strong>Why it happens:</strong> {pattern.why_it_happens}
                              </p>
                              {pattern.typical_example && (
                                <div className="mt-3 p-3 bg-slate-50 rounded-lg">
                                  <p className="text-xs font-medium text-slate-600 mb-1">Typical Example:</p>
                                  <p className="text-xs text-slate-700 italic">{pattern.typical_example}</p>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Recommendations */}
                  {report.recommendations && report.recommendations.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-green-600" />
                        Actionable Recommendations
                      </h3>
                      <div className="space-y-3">
                        {report.recommendations.map((rec, idx) => (
                          <Card key={idx} className="border-l-4 border-l-green-400">
                            <CardContent className="p-4">
                              <div className="flex items-start justify-between mb-2">
                                <h4 className="font-semibold text-slate-900 flex items-center gap-2">
                                  <span className="flex items-center justify-center w-6 h-6 bg-green-100 text-green-700 rounded-full text-xs font-bold">
                                    {idx + 1}
                                  </span>
                                  {rec.title}
                                </h4>
                                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-xs">
                                  Addresses: {rec.addresses_pattern}
                                </Badge>
                              </div>
                              <p className="text-sm text-slate-700 ml-8">
                                {rec.recommendation_logic}
                              </p>
                              {rec.data_driven_example && (
                                <div className="mt-3 ml-8 p-3 bg-green-50 rounded-lg">
                                  <p className="text-xs font-medium text-green-800 mb-1">Example:</p>
                                  <p className="text-xs text-green-900">{rec.data_driven_example}</p>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Next Actions */}
                  <div className="flex flex-col md:flex-row gap-3 pt-4">
                    <Button
                      variant="outline"
                      onClick={() => window.open(currentSheetUrl, '_blank')}
                      className="flex-1"
                      disabled={!currentSheetUrl}
                    >
                      <ExternalLink className="w-4 h-4 mr-2" />
                      View Detailed Sheet
                    </Button>
                    <Button
                      onClick={() => navigate(createPageUrl('ResultsToSlack'))}
                      className="flex-1 bg-blue-600 hover:bg-blue-700"
                    >
                      <Send className="w-4 h-4 mr-2" />
                      Share Results to Slack
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => navigate(createPageUrl('DataProcessor'))}
                      className="flex-1"
                    >
                      Process Another File
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Raw Analysis Data */}
            {analysisData && !report && currentWorkflowStep < 4 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileJson className="w-5 h-5" />
                    Error Data Summary
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-3 gap-4">
                    <div className="text-center p-4 bg-red-50 rounded-lg">
                      <div className="text-2xl font-bold text-red-600">
                        {analysisData.summary?.false_positives || 0}
                      </div>
                      <div className="text-sm text-slate-600">False Positives</div>
                    </div>
                    <div className="text-center p-4 bg-orange-50 rounded-lg">
                      <div className="text-2xl font-bold text-orange-600">
                        {analysisData.summary?.false_negatives || 0}
                      </div>
                      <div className="text-sm text-slate-600">False Negatives</div>
                    </div>
                    <div className="text-center p-4 bg-slate-50 rounded-lg">
                      <div className="text-2xl font-bold text-slate-900">
                        {analysisData.summary?.total_errors || 0}
                      </div>
                      <div className="text-sm text-slate-600">Total Errors</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>

      <ExportDialog
        open={exportDialogOpen}
        onOpenChange={setExportDialogOpen}
        job={job}
        onExportComplete={(sheetId, sheetUrl) => {
          setCurrentSheetId(sheetId);
          setCurrentSheetUrl(sheetUrl);
          setSheetCreatedAt(new Date());
          setCurrentWorkflowStep(2);
          if (job?.id) {
            localStorage.setItem(`analysis_sheet_${job.id}`, sheetId);
            localStorage.setItem(`analysis_sheet_url_${job.id}`, sheetUrl);
            localStorage.setItem(`analysis_sheet_timestamp_${job.id}`, new Date().toISOString());
          }
        }}
      />

      <PostExamplesDialog
        open={examplesDialog.open}
        onOpenChange={(open) => setExamplesDialog({ ...examplesDialog, open })}
        examples={examplesDialog.examples}
        errorType={examplesDialog.errorType}
        taskType={analysisData?.task_type || 'binary'}
      />
    </div>
  );
}
