
import React, { useState, useEffect } from "react";
import { ProcessingJob } from "@/api/entities";
import { UploadFile } from "@/api/integrations";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { BrainCircuit, Sparkles, Loader2, BarChart2, Send, CheckCircle, AlertCircle, Info, RefreshCw, Check } from "lucide-react";
import { Wand2, ExternalLink, TrendingUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RadialBarChart, RadialBar, PolarAngleAxis, ResponsiveContainer } from 'recharts';
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { getUserPreferences, saveUserPreferences } from "@/components/shared/userPreferences";
import InfoTooltip from "@/components/shared/InfoTooltip";

import ProjectUploadZone from "../components/processor/ProjectUploadZone";
import ProcessingConfiguration from "../components/processor/ProcessingConfiguration";
import ProcessingStatus from "../components/processor/ProcessingStatus";
import DataPreview from "../components/processor/DataPreview";
import ExportOptions from "../components/processor/ExportOptions";
import { DataProcessorEngine } from "../components/processor/DataProcessor";
import { extractFieldsFromXml } from "../components/processor/XmlFieldExtractor";
import SummaryLogDisplay from "../components/processor/SummaryLogDisplay";
import ConfigLibraryDialog from "../components/processor/ConfigLibraryDialog";
import LoadingOverlay from "../components/shared/LoadingOverlay";
import OnboardingTour from "../components/shared/OnboardingTour";
import StepIndicator from "../components/shared/StepIndicator";
import FilteringFunnel from "../components/processor/FilteringFunnel";
import { SimpleDataFlattener } from "../components/processor/SimpleDataFlattener"; // NEW

const PROCESSING_STEPS = [
  { id: 'upload', label: 'Upload Files' },
  { id: 'configure', label: 'Configure' },
  { id: 'process', label: 'Process Data' },
  { id: 'results', label: 'View Results' }
];

export default function DataProcessor() {
  const navigate = useNavigate();

  const [currentJob, setCurrentJob] = useState(null);
  const [dataFile, setDataFile] = useState(null);
  const [configFile, setConfigFile] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [processingMessage, setProcessingMessage] = useState('Initializing...');
  const [processingProgress, setProcessingProgress] = useState(0);
  const [previewData, setPreviewData] = useState(null);
  const [summaryData, setSummaryData] = useState(null);
  const [performanceMetrics, setPerformanceMetrics] = useState(null);

  const [excludedEmails, setExcludedEmails] = useState("");
  const [availableColumns, setAvailableColumns] = useState(["_id", "is_relevant", "dataset"]);
  const [promptEngColumns, setPromptEngColumns] = useState(["_id", "is_relevant", "dataset"]);
  const [databaseExportColumns, setDatabaseExportColumns] = useState(["_id", "platform", "GT", "MODEL_PREDICTION", "annotator"]);

  const [xmlContent, setXmlContent] = useState('');
  const [configMode, setConfigMode] = useState('library');
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);

  const [showFlowDecision, setShowFlowDecision] = useState(false);

  const [jsonFields, setJsonFields] = useState([]);
  const [xmlFields, setXmlFields] = useState([]);

  const [currentProcessingStep, setCurrentProcessingStep] = useState(1);

  // New Phase 1 configuration state
  const [taskType, setTaskType] = useState('binary');
  const [primaryField, setPrimaryField] = useState('is_relevant');
  const [goldenStrategy, setGoldenStrategy] = useState('first_accepted');
  const [minHumanAnnotations, setMinHumanAnnotations] = useState(1);
  const [filterByGoldenValue, setFilterByGoldenValue] = useState('');
  const [excludeSkipped, setExcludeSkipped] = useState(true);
  const [expertEmails, setExpertEmails] = useState('');
  const [toleranceThreshold, setToleranceThreshold] = useState(1.2); // New state for tolerance threshold

  const [noValidDataError, setNoValidDataError] = useState(null);

  // NEW: Processing Purpose Selection
  const [processingPurpose, setProcessingPurpose] = useState('evaluate'); // 'evaluate' or 'prepare'

  // NEW: Option to save to history
  const [saveToHistory, setSaveToHistory] = useState(true);


  // Load user preferences on mount
  useEffect(() => {
    const prefs = getUserPreferences();
    setExcludedEmails(prefs.excludedEmails);
    if (prefs.googleFolderId) {
      localStorage.setItem('b44_targetFolderId', prefs.googleFolderId);
    }
  }, []);

  useEffect(() => {
    const baseFields = ["_id", "is_relevant", "dataset"];
    const combined = [...new Set([...baseFields, ...jsonFields, ...xmlFields])].sort();
    setAvailableColumns(combined);

    // 🎯 FIX: Enhanced default column selection for prompt eng
    const newDefaultPromptFields = [
      '_id',
      'ground_truth',
      'model_prediction',
      'is_relevant',
      'sentiment',
      'categories',
      'main_category',
      'dataset',
      'client_id',
      'config_id',
      'platform',
      'website',
      'human_annotator',
      'model_annotator',
      'golden_strategy',
      'task_type',
      // Include common post.data fields
      'post_text',
      'url',
      'title',
      'content',
      'description',
      'network'
    ].filter(field => combined.includes(field) || ['_id', 'ground_truth', 'model_prediction', 'human_annotator', 'model_annotator', 'golden_strategy', 'task_type'].includes(field));

    setPromptEngColumns(prev => {
      // These are fields that are either critical (_id, ground_truth) or are dynamically generated by the processor
      const trulyCriticalAndGenerated = [
        '_id', 'ground_truth', 'model_prediction', 
        'human_annotator', 'model_annotator', 'golden_strategy', 'task_type'
      ].filter(field => combined.includes(field) || ['_id', 'ground_truth', 'model_prediction', 'human_annotator', 'model_annotator', 'golden_strategy', 'task_type'].includes(field));

      if (prev.length === 0) {
        // If no prior selection, use the expanded default set
        return newDefaultPromptFields.sort();
      } else {
        // If there's a previous selection, prioritize it but ensure critical fields are present
        const currentSelection = new Set();

        // Add all critical/generated fields that are actually available (in combined or inherently generated)
        trulyCriticalAndGenerated.forEach(field => currentSelection.add(field));

        // Add user's previous selections, but only if they are still valid (present in `combined` or a generated field)
        prev.forEach(field => {
          if (combined.includes(field) || trulyCriticalAndGenerated.includes(field)) {
             currentSelection.add(field);
          }
        });

        return Array.from(currentSelection).sort();
      }
    });

    // Set default database export columns
    const defaultDbFields = combined.filter((field) =>
      [
        '_id', 'platform', 'GT', 'MODEL_PREDICTION', 'annotator', 'is_relevant',
        'sentiment', 'categories', 'lead_time', 'annotation_created_at', 'client_id'
      ].includes(field)
    );
    
    setDatabaseExportColumns(prev => {
      if (prev.length === 0 || !prev.every(col => combined.includes(col))) {
        return defaultDbFields.length > 0 ? defaultDbFields : combined.slice(0, Math.min(10, combined.length));
      }
      return prev.filter(col => combined.includes(col));
    });
  }, [jsonFields, xmlFields]);

  // Update processing step based on state
  useEffect(() => {
    if (showFlowDecision) {
      setCurrentProcessingStep(4);
    } else if (processing || currentJob) {
      setCurrentProcessingStep(3);
    } else if (dataFile && (configFile || xmlContent)) {
      setCurrentProcessingStep(2);
    } else {
      setCurrentProcessingStep(1);
    }
  }, [showFlowDecision, processing, currentJob, dataFile, configFile, xmlContent]);

  const uploadFileWithRetry = async (file, maxRetries = 3, initialDelay = 3000) => {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const result = await UploadFile({ file });
        console.log(`✓ File ${file.name} uploaded successfully on attempt ${attempt}`);
        return result;
      } catch (error) {
        console.error(`Upload attempt ${attempt} failed for file ${file.name}:`, error);

        // Check if it's a timeout or server error that we should retry
        const errorMessage = error.message || '';
        const errorStatus = error.response?.status || 0;
        
        const isTimeoutOrServerError =
          errorMessage.includes('DatabaseTimeout') ||
          errorMessage.includes('timeout') ||
          errorMessage.includes('status code 5') ||
          errorStatus >= 500;

        // If this is the last attempt
        if (attempt === maxRetries) {
          console.warn(`⚠ Gave up on uploading ${file.name} after ${maxRetries} attempts.`);
          if (isTimeoutOrServerError) {
              throw new Error(`File backup skipped due to timeout. Your data was processed successfully.`);
          } else {
              throw new Error(`File backup failed: ${errorMessage}. Your data was processed successfully.`);
          }
        }
        
        // If it's not a retryable error, give up immediately
        if (!isTimeoutOrServerError) {
          console.warn(`⚠ Non-retryable error for ${file.name}:`, errorMessage);
          throw new Error(`File backup failed: ${errorMessage}. Your data was processed successfully.`);
        }

        // Exponential backoff: 3s, 6s, 12s
        const delay = initialDelay * Math.pow(2, attempt - 1);
        console.log(`⏳ Retrying ${file.name} in ${delay}ms... (attempt ${attempt + 1}/${maxRetries})`);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  };

  const handleXmlUpdate = (content) => {
    if (content.trim()) {
        const extractedFields = extractFieldsFromXml(content);
        setXmlFields(extractedFields);
    } else {
        setXmlFields([]);
    }
  };

  const handleDataFileChange = async (file) => {
    if (!file) {
      setDataFile(null);
      setJsonFields([]);
      return;
    }
    setDataFile(file);

    try {
      const content = await file.text();
      const data = JSON.parse(content);
      if (Array.isArray(data) && data.length > 0) {
        const fields = new Set();
        data.slice(0, 10).forEach(post => {
          if (post && post.data && typeof post.data === 'object') {
            Object.keys(post.data).forEach(key => fields.add(key));
          }
        });
        setJsonFields(Array.from(fields));
      }
    } catch (e) {
      console.error("Failed to parse JSON file for fields", e);
      setJsonFields([]);
    }
  };

  const handleXmlContentChange = (content) => {
    setXmlContent(content);
    handleXmlUpdate(content);
  };

  const handleConfigFileChange = (file) => {
    setConfigFile(file);
    if (file && configMode === 'upload') {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target.result;
        handleXmlUpdate(content);
      };
      reader.readAsText(file);
    }
  };

  const handleConfigSelect = (config) => {
    if (!config || !config.xml_content) return;

    setXmlContent(config.xml_content);
    const newConfigFile = new File([new Blob([config.xml_content], { type: 'text/xml' })], config.name, { type: 'text/xml' });
    setConfigFile(newConfigFile);
    handleXmlUpdate(config.xml_content);
    setConfigMode('paste');
    setIsLibraryOpen(false);
  };

  const startProcessing = async () => {
    if (!dataFile) {
      alert('Please upload the JSON data file.');
      return;
    }

    let configToProcess = null;
    if (configMode === 'upload') {
      if (!configFile) {
        alert('Please upload the XML config file, or switch to paste mode and provide content.');
        return;
      }
      configToProcess = configFile;
    } else if (configMode === 'paste') {
      if (!xmlContent) {
        alert('Please paste the XML content.');
        return;
      }
      configToProcess = new File([new Blob([xmlContent], { type: 'text/xml' })], "pasted_config.xml", { type: 'text/xml' });
    } else if (configMode === 'library') {
      if (!xmlContent) {
        alert('Please select a configuration from the library.');
        return;
      }
      configToProcess = new File([new Blob([xmlContent], { type: 'text/xml' })], "library_config.xml", { type: 'text/xml' });
    }
    else {
      alert('Invalid configuration mode.');
      return;
    }

    if (!configToProcess) {
      alert('XML config is missing or invalid.');
      return;
    }

    // Save preferences (common for both modes)
    saveUserPreferences({ excludedEmails });

    setProcessing(true);
    setProcessingProgress(0);
    setProcessingMessage('Initializing...');
    setPreviewData(null);
    setSummaryData(null);
    setPerformanceMetrics(null);
    setCurrentJob(null);
    setShowFlowDecision(false);
    setNoValidDataError(null);

    let job; // Declare job here for common scope
    let dataFileContent;
    let jsonData;

    try {
      setProcessingMessage('Reading data file...');
      setProcessingProgress(10);
      dataFileContent = await dataFile.text();
      jsonData = JSON.parse(dataFileContent);

      // --- NEW PATH: Data Preparation (Simple JSON to CSV Flattening) ---
      if (processingPurpose === 'prepare') {
        setProcessingMessage('Preparing data for export...');
        setProcessingProgress(20);

        // Create a job object
        if (saveToHistory) {
          job = await ProcessingJob.create({
            filename: dataFile.name,
            config_filename: configToProcess.name,
            status: "uploaded", // Status will quickly change to processing
            processing_purpose: 'prepare',
            task_type: 'data_preparation', // A specific task type for preparation
            job_config: { // Store selected columns for history
              prompt_eng_columns: promptEngColumns,
            },
            prompt_eng_records: 0,
          });
        } else {
          // Temporary job object for local processing
          job = {
            id: 'temp-' + Date.now(),
            filename: dataFile.name,
            config_filename: configToProcess.name,
            status: "uploaded", // Status will quickly change to processing
            processing_purpose: 'prepare',
            task_type: 'data_preparation',
            job_config: {
              prompt_eng_columns: promptEngColumns,
            },
            // Add default empty values for other fields a real job might have
            total_posts: 0,
            golden_annotations: 0, // Not applicable for prepare, but for consistency
            validation_results: { status: 'N/A' }, // Not applicable for prepare
            split_method: 'none', // Not applicable for prepare
            train_records: 0, test_records: 0, // Not applicable for prepare
            csv_export_url: '', // Not applicable for prepare, but included
            train_prompt_eng_url: '', test_prompt_eng_url: '', // Not applicable for prepare
            summary_log_url: '', // Not applicable for prepare
            analysis_data_url: '', // Not applicable for prepare
            error_message: null,
            prompt_eng_records: 0,
            prompt_eng_url: '',
          };
        }
        setCurrentJob(job); // Update UI immediately

        setProcessingMessage('Flattening data...');
        setProcessingProgress(40);
        
        // Simple flattening with ONLY selected columns
        const flattener = new SimpleDataFlattener(promptEngColumns);
        // Assuming SimpleDataFlattener.processData now returns { data: flattenedData, headers, totalRecords }
        const flattenerResult = flattener.processData(jsonData); 
        const flattenedData = flattenerResult.data;
        const headers = flattenerResult.headers;
        const totalRecords = flattenerResult.totalRecords; // Extract totalRecords

        if (!flattenedData || flattenedData.length === 0) {
          setProcessingMessage('Processing complete - No data to export');
          setProcessingProgress(100);
          
          const errorDetails = {
            totalPosts: jsonData.length,
            filteredOut: jsonData.length - totalRecords, // Use totalRecords
            reason: 'The data either contained no valid records or resulted in no output after flattening with the selected columns. This might happen if your JSON structure doesn\'t match the expected format for flattening, or if no data rows were found.',
            filtering_funnel: {
                initial_count: jsonData.length,
                stages: [
                    { label: 'Total Records in File', count: jsonData.length },
                    { label: 'Flattened & Exportable', count: totalRecords, color: 'blue' } // Use totalRecords
                ]
            }
          };
          setNoValidDataError(errorDetails);
          
          if (saveToHistory && job.id && !job.id.startsWith('temp-')) {
            await ProcessingJob.update(job.id, { 
              status: "completed",
              error_message: `No data to export: ${errorDetails.reason}`
            });
            const updatedJob = await ProcessingJob.get(job.id);
            setCurrentJob(updatedJob);
          } else {
            setCurrentJob((prev) => prev ? { 
              ...prev, 
              status: "completed", 
              error_message: `No data to export: ${errorDetails.reason}` 
            } : null);
          }
          setProcessing(false);
          return; // Exit early
        }

        setProcessingMessage('Generating CSV...');
        setProcessingProgress(70);

        // For prepare mode, summary data will be simple
        const simpleSummary = {
          total_prompt_eng_records: totalRecords, // Use totalRecords
          total_posts: totalRecords, // Use totalRecords
          filtering_funnel: {
              initial_count: jsonData.length,
              stages: [
                  { label: 'Total Records in File', count: jsonData.length },
                  { label: 'Flattened & Exportable', count: totalRecords, color: 'blue' } // Use totalRecords
              ]
          }
        };
        setSummaryData(simpleSummary);

        const csvContent = convertToCSV(flattenedData, headers, generateCSVMetadata(job, simpleSummary));
        const csvFile = new File([csvContent], `${job.filename.replace(/\.[^/.]+$/, "")}_prompt_eng.csv`, { type: 'text/csv' });
        
        setProcessingMessage('Uploading CSV...');
        setProcessingProgress(90);

        const uploadResult = await uploadFileWithRetry(csvFile);

        const updatePayload = {
            status: 'completed',
            prompt_eng_url: uploadResult?.file_url || '',
            prompt_eng_records: totalRecords, // Use totalRecords
            total_posts: totalRecords, // Total posts here refers to exported posts (use totalRecords)
        };

        if (saveToHistory && job.id && !job.id.startsWith('temp-')) {
            await ProcessingJob.update(job.id, updatePayload);
            const updatedJob = await ProcessingJob.get(job.id);
            setCurrentJob(updatedJob);
        } else {
            setCurrentJob((prev) => ({ ...prev, ...updatePayload }));
        }

        sessionStorage.setItem('fullProcessResults', JSON.stringify({
            projectId: dataFile.name.replace(/\.[^/.]+$/, "") || 'Unknown Project',
            purpose: 'prepare',
            totalRecords: totalRecords, // Use totalRecords
            jobId: saveToHistory && job.id && !job.id.startsWith('temp-') ? job.id : null,
            timestamp: Date.now(),
            savedToHistory: saveToHistory
        }));

        setProcessingProgress(100);
        setProcessingMessage('Processing complete!');
        setTimeout(() => {
            setShowFlowDecision(true);
            setProcessing(false);
        }, 500);
        return; // IMPORTANT: Exit here for 'prepare' mode
      }

      // --- ORIGINAL PATH: Model Evaluation ---
      const emailsToExcludeList = excludedEmails.split(',').map((e) => e.trim()).filter((e) => e);
      const expertEmailsList = expertEmails.split(',').map((e) => e.trim()).filter((e) => e);
      
      setProcessingMessage('Creating processing job...');
      setProcessingProgress(20); // Adjusted progress
      
      // Only create job record if saveToHistory is true
      if (saveToHistory) {
        job = await ProcessingJob.create({
          filename: dataFile.name,
          config_filename: configToProcess.name,
          status: "uploaded",
          processing_purpose: processingPurpose, // 'evaluate'
          task_type: taskType,
          primary_field: primaryField,
          golden_annotation_strategy: goldenStrategy,
          job_config: {
            excluded_emails: emailsToExcludeList,
            prompt_eng_columns: promptEngColumns,
            database_export_columns: databaseExportColumns,
            min_human_annotations: minHumanAnnotations,
            filter_by_golden_value: (filterByGoldenValue || null),
            exclude_skipped: excludeSkipped,
            expert_annotator_emails: expertEmailsList,
            tolerance_threshold: toleranceThreshold
          },
          prompt_eng_records: 0,
        });
        setCurrentJob(job);
      } else {
        job = {
          id: 'temp-' + Date.now(),
          filename: dataFile.name,
          config_filename: configToProcess.name,
          status: "processing",
          processing_purpose: processingPurpose, // 'evaluate'
          task_type: taskType,
          primary_field: primaryField,
          golden_annotation_strategy: goldenStrategy,
          job_config: {
            excluded_emails: emailsToExcludeList,
            prompt_eng_columns: promptEngColumns,
            database_export_columns: databaseExportColumns,
            min_human_annotations: minHumanAnnotations,
            filter_by_golden_value: (filterByGoldenValue || null),
            exclude_skipped: excludeSkipped,
            expert_annotator_emails: expertEmailsList,
            tolerance_threshold: toleranceThreshold
          },
          // ... other default fields for temp job ...
          total_posts: 0, golden_annotations: 0, validation_results: { status: 'N/A' },
          split_method: 'none', train_records: 0, test_records: 0,
          csv_export_url: '', train_prompt_eng_url: '', test_prompt_eng_url: '',
          summary_log_url: '', analysis_data_url: '', error_message: null,
          prompt_eng_records: 0, prompt_eng_url: '',
        };
        setCurrentJob(job);
      }

      const configFileContent = await configToProcess.text();
      
      setProcessingMessage('Processing your data...');
      setProcessingProgress(40);
      
      const processedResult = await processFiles(job, dataFileContent, configFileContent);

      if (!processedResult || !processedResult.promptEngData || processedResult.promptEngData.length === 0) {
        setProcessingMessage('Processing complete - No valid data');
        setProcessingProgress(100);
        
        const errorDetails = {
          totalPosts: processedResult?.summary_statistics?.total_posts || 0,
          filteredOut: processedResult?.summary_statistics?.posts_filtered_out || 0,
          withGolden: processedResult?.summary_statistics?.posts_with_golden || 0,
          withModel: processedResult?.summary_statistics?.posts_with_model_predictions || 0,
          withBoth: processedResult?.summary_statistics?.posts_with_both_annotations || 0,
          noCompletedAnnotations: processedResult?.summary_statistics?.posts_with_no_completed_annotations || 0,
          filteredByMinAnnotations: processedResult?.summary_statistics?.posts_filtered_by_min_annotations || 0,
          filteredByTaggable: processedResult?.summary_statistics?.posts_filtered_by_taggable || 0,
          reason: processedResult?.summary_statistics?.posts_with_both_annotations === 0 
            ? 'No posts have both human ground truth AND model predictions. You need both to calculate performance metrics.'
            : 'All posts were filtered out based on your configuration criteria.',
          filtering_funnel: processedResult?.summary_statistics?.filtering_funnel
        };
        
        setNoValidDataError(errorDetails);
        
        if (saveToHistory && job.id && !job.id.startsWith('temp-')) {
          await ProcessingJob.update(job.id, { 
            status: "completed",
            error_message: `No valid data: ${errorDetails.reason}. Total posts: ${errorDetails.totalPosts}, Filtered out: ${errorDetails.filteredOut}`
          });
          const updatedJob = await ProcessingJob.get(job.id);
          setCurrentJob(updatedJob);
        } else {
          setCurrentJob((prev) => prev ? { 
            ...prev, 
            status: "completed", 
            error_message: `No valid data: ${errorDetails.reason}. Total posts: ${errorDetails.totalPosts}, Filtered out: ${errorDetails.filteredOut}` 
          } : null);
        }
        
        setProcessing(false);
        return;
      }

      if (processedResult) {
        setProcessingMessage('Generating export files...');
        setProcessingProgress(70);
        
        console.log('📤 Starting export generation...');
        await generateAndUploadExports(job, processedResult, promptEngColumns, databaseExportColumns);
        
        // 🎯 FIX: Immediately fetch and update currentJob after exports
        if (saveToHistory && job.id && !job.id.startsWith('temp-')) {
          const freshJob = await ProcessingJob.get(job.id);
          console.log('📤 Fresh job with URLs:', freshJob);
          setCurrentJob(freshJob);
        } else {
          // For temp jobs, manually update with the URLs from the export
          setCurrentJob(prev => ({
            ...prev,
            prompt_eng_url: prev?.prompt_eng_url,
            csv_export_url: prev?.csv_export_url,
            status: "completed"
          }));
        }

        if (saveToHistory && job.id && !job.id.startsWith('temp-') && processedResult.summary_statistics.error_analysis) {
          setProcessingMessage('Saving analysis data...');
          setProcessingProgress(85);
          
          await ProcessingJob.update(job.id, { status: "uploading_analysis" });
          setCurrentJob((prev) => prev ? { ...prev, status: "uploading_analysis" } : null);
          const analysisFile = new File(
            [JSON.stringify(processedResult.summary_statistics.error_analysis)],
            `analysis_${job.id}.json`,
            { type: 'application/json' }
          );
          const uploadResult = await uploadFileWithRetry(analysisFile);
          await ProcessingJob.update(job.id, { analysis_data_url: uploadResult.file_url });
        }

        setProcessingMessage('Finalizing...');
        setProcessingProgress(95);

        // Store different data based on purpose (only evaluate here as prepare returns early)
        sessionStorage.setItem('fullProcessResults', JSON.stringify({
          projectId: dataFile.name.replace(/\.[^/.]+$/, "") || 'Unknown Project',
          purpose: 'evaluate',
          performanceMetrics: processedResult.summary_statistics.performance_metrics,
          jobId: saveToHistory && job.id && !job.id.startsWith('temp-') ? job.id : null,
          timestamp: Date.now(),
          savedToHistory: saveToHistory
        }));
        
        if (saveToHistory && job.id && !job.id.startsWith('temp-')) {
          await ProcessingJob.update(job.id, { status: "completed" });
          const updatedJob = await ProcessingJob.get(job.id);
          setCurrentJob(updatedJob);
        } else {
          setCurrentJob((prev) => prev ? { ...prev, status: "completed" } : null);
        }
        
        setProcessingProgress(100);
        setProcessingMessage('Processing complete!');
        
        // Use setTimeout to ensure state updates complete before showing flow decision
        setTimeout(() => {
          setShowFlowDecision(true);
          setProcessing(false);
        }, 500);
      }
      
      // Only upload files in background if saving to history
      if (saveToHistory && job.id && !job.id.startsWith('temp-')) {
        setTimeout(() => uploadFilesInBackground(job, dataFile, configToProcess), 0);
      }

    } catch (error) {
      console.error("❌ Processing failed:", error);
      alert(`An error occurred during processing: ${error.message}. Please check the console for more details.`);
      setProcessing(false);

      if (job?.id && !job.id.startsWith('temp-') && saveToHistory) {
        await ProcessingJob.update(job.id, {
          status: "error",
          error_message: error.message || "Processing failed"
        });
        setCurrentJob((prev) => prev ? {
          ...prev,
          status: "error",
          error_message: error.message || "Processing failed"
        } : null);
      } else {
        setCurrentJob((prev) => prev ? {
          ...prev,
          status: "error",
          error_message: error.message || "Processing failed"
        } : null);
      }
    }
  };

  const uploadFilesInBackground = async (job, dataFile, configToProcess) => {
    // This function is only called if saveToHistory is true and job.id is a real ID.
    try {
      console.log('📦 Starting background file upload for job history...');
      
      await ProcessingJob.update(job.id, { status: "uploading_files" });
      setCurrentJob((prev) => prev ? { ...prev, status: "uploading_files" } : null);

      // Upload files with enhanced retry logic
      const uploadPromises = [
        uploadFileWithRetry(dataFile, 3, 5000).catch((err) => {
          console.warn('⚠ Data file upload failed after all retries:', err.message);
          return null;
        }),
        uploadFileWithRetry(configToProcess, 3, 5000).catch((err) => {
          console.warn('⚠ Config file upload failed after all retries:', err.message);
          return null;
        })
      ];

      const [dataUploadResult, configUploadResult] = await Promise.all(uploadPromises);

      // Update job with whatever succeeded
      const updateData = {};
      let uploadFailureMessage = '';
      
      if (dataUploadResult?.file_url) {
        updateData.data_file_url = dataUploadResult.file_url;
        console.log('✓ Data file backed up successfully');
      } else {
        uploadFailureMessage += 'Data file backup skipped. ';
      }
      
      if (configUploadResult?.file_url) {
        updateData.config_file_url = configUploadResult.file_url;
        console.log('✓ Config file backed up successfully');
      } else {
        uploadFailureMessage += 'Config file backup skipped. ';
      }

      // Update job status
      if (Object.keys(updateData).length > 0) {
        await ProcessingJob.update(job.id, updateData);
        console.log('✓ Background file upload completed successfully');
      } else {
        // Both uploads failed - update error message but don't fail the job
        await ProcessingJob.update(job.id, {
          error_message: (job.error_message ? job.error_message + "; " : "") + 
            `⚠ File backup skipped: ${uploadFailureMessage}Your data was processed successfully.`
        });
        console.warn('⚠ All background uploads failed, but job completed successfully');
      }
      
      setCurrentJob((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          ...updateData,
          error_message: uploadFailureMessage ? 
            `⚠ ${uploadFailureMessage}Your data was processed successfully.` : 
            prev.error_message
        };
      });

    } catch (uploadError) {
      // Catch any unexpected errors in the background upload process
      console.warn('⚠ Background file upload encountered an error:', uploadError.message);
      
      // Update job with warning but don't fail the overall process
      if (job?.id) {
        try {
          await ProcessingJob.update(job.id, {
            error_message: (job.error_message ? job.error_message + "; " : "") + 
              `⚠ File history backup failed: ${uploadError.message}. Your processed data and exports are still available.`
          });
        } catch (updateError) {
          console.error('Failed to update job with upload error:', updateError);
        }
        
        setCurrentJob((prev) => prev ? {
          ...prev,
          error_message: `⚠ File backup incomplete. Your data was processed successfully and all exports are available.`
        } : null);
      }
    }
  };

  const processFiles = async (job, dataFileContent, configFileContent) => {
    try {
      if (saveToHistory && job.id && !job.id.startsWith('temp-')) {
        await ProcessingJob.update(job.id, { status: "validating" });
      }
      setCurrentJob((prev) => prev ? { ...prev, status: "validating" } : null);

      const jsonData = JSON.parse(dataFileContent);
      
      // Create processor with enhanced configuration
      const processor = new DataProcessorEngine(
        job.job_config.excluded_emails || [],
        {
          taskType: job.task_type,
          primaryField: job.primary_field,
          goldenStrategy: job.golden_annotation_strategy,
          minHumanAnnotations: job.job_config.min_human_annotations,
          filterByGoldenValue: job.job_config.filter_by_golden_value,
          excludeSkipped: job.job_config.exclude_skipped,
          expertEmails: job.job_config.expert_annotator_emails || [],
          toleranceThreshold: job.job_config.tolerance_threshold, // Pass tolerance threshold to processor
          processingPurpose: job.processing_purpose // NEW: Pass purpose to processor config
        }
      );

      if (saveToHistory && job.id && !job.id.startsWith('temp-')) {
        await ProcessingJob.update(job.id, { status: "processing_data" });
      }
      setCurrentJob((prev) => prev ? { ...prev, status: "processing_data" } : null);

      const result = await processor.processData(jsonData, configFileContent);

      if (result.validation_status === "invalid") {
        throw new Error(result.error_message || "Invalid JSON or XML structure");
      }

      // 🎯 DEBUG: Log the results
      console.log('📊 Processing complete:', {
        purpose: job.processing_purpose,
        fullDataLength: result.splitResult?.fullData?.length,
        trainDataLength: result.splitResult?.trainData?.length,
        testDataLength: result.splitResult?.testData?.length,
        promptEngDataLength: result.promptEngData?.length
      });

      // Update job with correct counts
      const jobUpdatePayload = {
        total_posts: result.summary_statistics.total_posts,
        golden_annotations: result.summary_statistics.posts_with_golden,
        validation_results: { status: 'OK' },
        split_method: result.splitResult.splitMethod,
        train_records: 0,
        test_records: 0,
        prompt_eng_records: 0,
      };

      if (job.processing_purpose === 'prepare') {
        // 🎯 FIX: Use the actual deduplicated count for exported records
        const exportCount = result.splitResult.fullData?.length || result.promptEngData?.length || 0;
        console.log('🎯 Prepare mode: Setting export count to', exportCount);
        jobUpdatePayload.total_posts = exportCount;
        jobUpdatePayload.prompt_eng_records = exportCount;
      } else {
        jobUpdatePayload.train_records = result.splitResult.trainData?.length || 0;
        jobUpdatePayload.test_records = result.splitResult.testData?.length || 0;
        jobUpdatePayload.prompt_eng_records = result.promptEngData?.length || 0;
      }

      if (saveToHistory && job.id && !job.id.startsWith('temp-')) {
        console.log('💾 Updating job with payload:', jobUpdatePayload);
        await ProcessingJob.update(job.id, jobUpdatePayload);
      }

      setCurrentJob((prev) => {
        if (!prev) return null;
        const updatedJob = {
          ...prev,
          ...jobUpdatePayload,
          status: "generating_exports"
        };
        console.log('🔄 Updated currentJob:', updatedJob);
        return updatedJob;
      });

      setPreviewData(result.databaseData.slice(0, 5));
      setSummaryData({
        ...result.summary_statistics,
        split_method: result.splitResult.splitMethod,
        ...(job.processing_purpose === 'prepare' ? 
            { total_prompt_eng_records: result.splitResult.fullData?.length || result.promptEngData?.length || 0 } :
            { 
              train_records: result.splitResult.trainData?.length || 0,
              test_records: result.splitResult.testData?.length || 0,
            }
          ),
        bucket_stats: result.splitResult.bucketStats
      });
      setPerformanceMetrics(result.summary_statistics.performance_metrics);

      return result;

    } catch (error) {
      console.error("Processing failed:", error);
      const errorMessage = error.message || "Processing failed with an unexpected error.";
      if (saveToHistory && job.id && !job.id.startsWith('temp-')) {
        await ProcessingJob.update(job.id, { status: "error", error_message: errorMessage });
      }
      setCurrentJob((prev) => prev ? { ...prev, status: "error", error_message: errorMessage } : null);
      setProcessing(false);
      throw error;
    }
  };

  const generateCSVMetadata = (job, summaryStats) => {
    const timestamp = new Date().toISOString();
    const metrics = summaryStats?.performance_metrics || {};
    
    let metadataLines = [
      `# DataFlow Processing Export`,
      `# Generated: ${timestamp}`,
      `# Project: ${job.filename}`,
      `# Purpose: ${job.processing_purpose === 'evaluate' ? 'Model Evaluation' : 'Data Preparation'}`,
    ];

    if (job.processing_purpose === 'evaluate') {
      metadataLines.push(`# Task Type: ${job.task_type || 'binary'}`);
      metadataLines.push(`# Primary Field: ${job.primary_field || 'is_relevant'}`);
      metadataLines.push(`# Golden Strategy: ${job.golden_annotation_strategy || 'first_accepted'}`);
    }

    metadataLines.push(`#`);
    metadataLines.push(`# Processing Configuration:`);
    metadataLines.push(`#   - Min Human Annotations: ${job.job_config?.min_human_annotations || 1}`);
    metadataLines.push(`#   - Exclude Skipped: ${job.job_config?.exclude_skipped ? 'Yes' : 'No'}`);
    
    if (job.processing_purpose === 'evaluate') {
      metadataLines.push(`#   - Filter by Value: ${job.job_config?.filter_by_golden_value || 'None'}`);
      if (job.task_type === 'multiclass' && job.primary_field === 'sentiment' && job.job_config?.tolerance_threshold) {
        metadataLines.push(`#   - Tolerance Threshold: ${job.job_config.tolerance_threshold}`);
      }
    }

    if (job.processing_purpose === 'evaluate' && metrics && Object.keys(metrics).length > 0) {
      metadataLines.push(`#`);
      metadataLines.push(`# Performance Metrics:`);
      metadataLines.push(`#   - F1 Score: ${metrics.f1 || 0}%`);
      metadataLines.push(`#   - Precision: ${metrics.precision || 0}%`);
      metadataLines.push(`#   - Recall: ${metrics.recall || 0}%`);
      metadataLines.push(`#   - Evaluation Method: ${metrics.evaluation_method || 'standard'}`);
      
      if (summaryStats) {
        metadataLines.push(`#`);
        metadataLines.push(`# Data Statistics:`);
        metadataLines.push(`#   - Total Posts: ${summaryStats.total_posts || 0}`);
        metadataLines.push(`#   - Posts with Golden: ${summaryStats.posts_with_golden || 0}`);
        metadataLines.push(`#   - Posts Processed: ${summaryStats.posts_processed_for_metrics || 0}`);
      }
    } else if (job.processing_purpose === 'prepare' && summaryStats) {
      metadataLines.push(`#`);
      metadataLines.push(`# Data Statistics:`);
      metadataLines.push(`#   - Total Records Exported: ${summaryStats.total_prompt_eng_records || 0}`);
      metadataLines.push(`#   - Initial Records in File: ${summaryStats.filtering_funnel?.initial_count || 0}`); // Use funnel initial count
    }

    metadataLines.push(`#`);
    metadataLines.push(`# Column Configuration: Custom user-defined export schema applied`);
    metadataLines.push(`#`);
    
    return metadataLines.join('\n') + '\n';
  };

  const generateAndUploadExports = async (job, processedData, selectedPromptEngColumns, selectedDatabaseColumns) => {
    if (!job || !processedData) return;
    
    if (saveToHistory && job.id && !job.id.startsWith('temp-')) {
      await ProcessingJob.update(job.id, { status: "generating_exports" });
    }
    setCurrentJob((prev) => prev ? { ...prev, status: "generating_exports" } : null);

    try {
        const { databaseData, splitResult, dynamic_headers, summary_statistics } = processedData;
        const { trainData, testData, fullData, splitMethod, bucketStats } = splitResult || {};

        const exportUploadPromises = [];
        const updatePayload = {
            processed_posts: databaseData.length,
            split_method: splitMethod,
            split_stats: bucketStats,
            prompt_eng_url: undefined,
            train_prompt_eng_url: undefined,
            test_prompt_eng_url: undefined,
            prompt_eng_records: 0, // Ensure this is initialized for prepare mode if not already
        };

        // Generate metadata header
        const metadata = generateCSVMetadata(job, summary_statistics);

        if (databaseData.length > 0) {
            // Use custom column order if provided, otherwise use all available columns
            const dbCsvHeaders = selectedDatabaseColumns.length > 0 ? 
              selectedDatabaseColumns.filter(col => dynamic_headers.includes(col) || Object.keys(databaseData[0]).includes(col)) :
              Object.keys(databaseData[0]) || dynamic_headers;
            
            const dbCsv = convertToCSV(databaseData, dbCsvHeaders, metadata);
            const dbFile = new File([dbCsv], `${job.filename.replace(/\.[^/.]+$/, "")}_database_export.csv`, { type: 'text/csv' });
            exportUploadPromises.push(
                uploadFileWithRetry(dbFile).then(result => {
                    if(result?.file_url) updatePayload.csv_export_url = result.file_url;
                }).catch(e => console.warn("DB CSV upload failed:", e))
            );
        }

        // 🎯 NEW: For data preparation mode, export fullData as single prompt_eng CSV (this block will actually not be reached anymore, as prepare mode returns early)
        if (job.processing_purpose === 'prepare') {
            console.log('🎯 Prepare mode: Exporting fullData', fullData?.length, 'records');
            if (fullData && fullData.length > 0) {
                const fullCsv = convertToCSV(fullData, selectedPromptEngColumns, metadata);
                const fullFile = new File([fullCsv], `${job.filename.replace(/\.[^/.]+$/, "")}_prompt_eng.csv`, { type: 'text/csv' });
                exportUploadPromises.push(
                    uploadFileWithRetry(fullFile).then(result => {
                        if(result?.file_url) {
                            console.log('✅ Prompt eng CSV uploaded:', result.file_url);
                            updatePayload.prompt_eng_url = result.file_url;
                            updatePayload.prompt_eng_records = fullData.length;
                        }
                    }).catch(e => console.warn("Full prompt eng CSV upload failed:", e))
                );
            }
        } else { // Original train/test split exports (for evaluate mode)
            if (trainData && trainData.length > 0) {
                const trainCsv = convertToCSV(trainData, selectedPromptEngColumns, metadata);
                const trainFile = new File([trainCsv], `${job.filename.replace(/\.[^/.]+$/, "")}_train_prompt_eng.csv`, { type: 'text/csv' });
                exportUploadPromises.push(
                    uploadFileWithRetry(trainFile).then(result => {
                        if(result?.file_url) updatePayload.train_prompt_eng_url = result.file_url;
                    }).catch(e => console.warn("Train CSV upload failed:", e))
                );
            }

            if (testData && testData.length > 0) {
                const testCsv = convertToCSV(testData, selectedPromptEngColumns, metadata);
                const testFile = new File([testCsv], `${job.filename.replace(/\.[^/.]+$/, "")}_test_prompt_eng.csv`, { type: 'text/csv' });
                exportUploadPromises.push(
                    uploadFileWithRetry(testFile).then(result => {
                        if(result?.file_url) updatePayload.test_prompt_eng_url = result.file_url;
                    }).catch(e => console.warn("Test CSV upload failed:", e))
                );
            }
        }

        if (summary_statistics) {
          const summaryCsv = convertToCSV([summary_statistics], Object.keys(summary_statistics));
          const summaryFile = new File([summaryCsv], `${job.filename.replace(/\.[^/.]+$/, "")}_summary_log.csv`, { type: 'text/csv' });
          exportUploadPromises.push(
            uploadFileWithRetry(summaryFile).then(result => {
              if (result?.file_url) updatePayload.summary_log_url = result.file_url;
            }).catch(e => console.warn("Summary log upload failed:", e))
          );
        }
        
        await Promise.all(exportUploadPromises);
        
        console.log('💾 Final update payload:', updatePayload);
        
        if (saveToHistory && job.id && !job.id.startsWith('temp-')) {
          await ProcessingJob.update(job.id, updatePayload);
        }
        setCurrentJob(prev => prev ? { ...prev, ...updatePayload } : null);

    } catch (error) {
        console.error("Export generation and upload failed:", error);
        if (saveToHistory && job.id && !job.id.startsWith('temp-')) {
          await ProcessingJob.update(job.id, {
              error_message: (job.error_message ? job.error_message + "; " : "") + `Export generation failed: ${error.message}`
          });
        }
        setCurrentJob((prev) => prev ? {
          ...prev,
          error_message: (prev.error_message ? prev.error_message + "; " : "") + `Export generation failed: ${error.message}`
        } : null);
    }
  };

  const convertToCSV = (data, headers, metadata = '') => {
    if (!data || data.length === 0) return metadata;

    const uniqueHeaders = headers ? [...new Set(headers)] : Object.keys(data[0]);
    const csvHeaders = uniqueHeaders.join(',');

    const csvRows = data.map((row) =>
    uniqueHeaders.map((header) => {
      let value = row[header];

      if (header === 'GT') {
        value = value ? 'TRUE' : 'FALSE';
      } else if (typeof value === 'string') {
        const lowerValue = value.toLowerCase();
        if (lowerValue === 'yes') {
          value = 'TRUE';
        } else if (lowerValue === 'no') {
          value = 'FALSE';
        }
      }

      value = value ?? '';

      if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      if (Array.isArray(value)) {
        return `"${value.join(';')}"`;
      }
      return value;
    }).join(',')
    );

    return metadata + [csvHeaders, ...csvRows].join('\n');
  };

  const handleFlowChoice = (flowType) => {
    sessionStorage.setItem('flowType', flowType);
    const fullProcessResults = JSON.parse(sessionStorage.getItem('fullProcessResults'));
    const jobId = fullProcessResults?.jobId;

    if (flowType === 'error-analysis') {
      if (jobId) {
        navigate(createPageUrl('DataAnalysis') + '?jobId=' + jobId);
      } else {
        // If not saved to history, we can still navigate but without a job ID
        // The DataAnalysis page should handle a missing jobId gracefully
        navigate(createPageUrl('DataAnalysis'));
      }
    } else {
      navigate(createPageUrl('ResultsToSlack'));
    }
  };

  const resetFlow = () => {
    setCurrentJob(null);
    setDataFile(null);
    setConfigFile(null);
    setPreviewData(null);
    setSummaryData(null);
    setProcessing(false);
    setPromptEngColumns(["_id", "is_relevant", "dataset"]);
    setDatabaseExportColumns(["_id", "platform", "GT", "MODEL_PREDICTION", "annotator"]);
    setAvailableColumns(["_id", "is_relevant", "dataset"]);
    setXmlContent('');
    setConfigMode('library');
    setIsLibraryOpen(false);
    setPerformanceMetrics(null);
    setShowFlowDecision(false);
    setJsonFields([]);
    setXmlFields([]);
    // Reset new configuration states as well
    setTaskType('binary');
    setPrimaryField('is_relevant');
    setGoldenStrategy('first_accepted');
    setMinHumanAnnotations(1);
    setFilterByGoldenValue('');
    setExcludeSkipped(true);
    setExpertEmails('');
    setToleranceThreshold(1.2); // Reset tolerance threshold
    setNoValidDataError(null); // Reset no valid data error
    setSaveToHistory(true); // Reset save to history option
    setProcessingPurpose('evaluate'); // NEW: Reset purpose
  };

  const handleResetAfterNoData = () => {
    setNoValidDataError(null);
    resetFlow();
  };

  const f1Score = performanceMetrics?.f1 || 0;
  const userF1Threshold = getUserPreferences().f1Threshold || 90; // Default to 90 if not set
  const f1Data = [{ value: f1Score, fill: f1Score >= userF1Threshold ? '#10B981' : f1Score >= 70 ? '#F59E0B' : '#EF4444' }];
  

  return (
    <div className="min-h-screen bg-background p-6">
      <LoadingOverlay 
        visible={processing}
        message={processingMessage}
        progress={processingProgress}
      />
      
      <OnboardingTour 
        dataFile={dataFile}
        configFile={configFile}
        xmlContent={xmlContent}
        processing={processing}
      />
      
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="text-center space-y-4 pt-8">
          <div className="w-16 h-16 bg-white border rounded-2xl mx-auto flex items-center justify-center shadow-sm">
            <BrainCircuit className="w-8 h-8 text-blue-600" />
          </div>
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">HumanSignal Formatting</h1>
            <p className="text-xl text-slate-600 max-w-2xl mx-auto">Upload Humansignal json and labeling config for perfectly structured CSVs.</p>
          </div>
        </div>

        {!showFlowDecision && !processing && !noValidDataError && (
          <StepIndicator steps={PROCESSING_STEPS} currentStep={currentProcessingStep} />
        )}

        <div className="space-y-6">
          {/* No Valid Data Error State */}
          {noValidDataError && (
            <Card className="shadow-xl border-0 bg-gradient-to-br from-amber-50 to-orange-50 ring-2 ring-amber-300">
              <CardHeader className="text-center pb-6">
                <div className="w-16 h-16 bg-amber-100 rounded-2xl mx-auto flex items-center justify-center mb-4 shadow-md">
                  <AlertCircle className="w-8 h-8 text-amber-600" />
                </div>
                <CardTitle className="text-2xl font-bold text-slate-900">No Valid Data Found</CardTitle>
                <p className="text-slate-600 mt-2">{noValidDataError.reason}</p>
              </CardHeader>
              
              <CardContent className="space-y-6">
                {noValidDataError.filtering_funnel && (
                  <FilteringFunnel funnelData={noValidDataError.filtering_funnel} />
                )}

                <div className="bg-white rounded-xl p-6 border-2 border-amber-200">
                  <h3 className="font-semibold text-amber-900 mb-4 flex items-center gap-2">
                    <Info className="w-5 h-5" />
                    Current Data Statistics
                  </h3>
                  <div className="space-y-3 text-sm text-slate-700">
                    <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                      <span className="font-medium">Total Posts in File:</span>
                      <Badge variant="outline" className="text-base">{noValidDataError.totalPosts}</Badge>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-amber-50 rounded-lg">
                      <span className="font-medium">Posts Filtered Out:</span>
                      <Badge className="bg-amber-600 text-white text-base">{noValidDataError.filteredOut}</Badge>
                    </div>
                    {noValidDataError.noCompletedAnnotations > 0 && (
                      <div className="flex justify-between items-center p-3 bg-amber-50 rounded-lg">
                        <span className="font-medium">Posts with Only Drafts:</span>
                        <Badge className="bg-amber-600 text-white text-base">{noValidDataError.noCompletedAnnotations}</Badge>
                      </div>
                    )}
                    {noValidDataError.filteredByMinAnnotations > 0 && (
                      <div className="flex justify-between items-center p-3 bg-amber-50 rounded-lg">
                        <span className="font-medium">Filtered by Minimum Annotations:</span>
                        <Badge className="bg-amber-600 text-white text-base">{noValidDataError.filteredByMinAnnotations}</Badge>
                    </div>
                    )}
                    {noValidDataError.filteredByTaggable > 0 && (
                      <div className="flex justify-between items-center p-3 bg-amber-50 rounded-lg">
                        <span className="font-medium">Filtered by "Not Taggable":</span>
                        <Badge className="bg-amber-600 text-white text-base">{noValidDataError.filteredByTaggable}</Badge>
                      </div>
                    )}
                    <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                      <span className="font-medium">Posts with Golden Annotations (GT):</span>
                      <Badge className="bg-blue-600 text-white text-base">{noValidDataError.withGolden}</Badge>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                      <span className="font-medium">Posts with Model Predictions:</span>
                      <Badge className="bg-blue-600 text-white text-base">{noValidDataError.withModel}</Badge>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                      <span className="font-medium">Posts with BOTH GT & Model Predictions:</span>
                      <Badge className="bg-red-600 text-white text-base">{noValidDataError.withBoth}</Badge>
                    </div>
                  </div>
                </div>

                <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-6">
                  <h3 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
                    <CheckCircle className="w-5 h-5" />
                    How to Fix This
                  </h3>
                  <ul className="space-y-2 text-sm text-blue-800">
                    {noValidDataError.withBoth === 0 && processingPurpose === 'evaluate' && (
                      <li className="flex items-start gap-2">
                        <span className="text-blue-600 font-bold mt-0.5">•</span>
                        <span>
                          <strong>Ensure both Golden Annotations and Model Predictions exist:</strong> Performance metrics require posts with both human ground truth (GT) and model predictions.
                          Verify your data contains `ground_truth` and `model_prediction` fields, or that your configuration maps them correctly.
                        </span>
                      </li>
                    )}
                    <li className="flex items-start gap-2">
                      <span className="text-blue-600 font-bold mt-0.5">•</span>
                      <span><strong>Lower the minimum annotations requirement</strong> - Your current setting might be higher than the actual annotations per post</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-blue-600 font-bold mt-0.5">•</span>
                      <span><strong>Change the golden annotation strategy</strong> - Try "First Accepted" instead of "Majority Vote" or "Expert Review"</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-blue-600 font-bold mt-0.5">•</span>
                      <span><strong>Remove the golden value filter</strong> - If you're filtering by a specific value, try removing that filter</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-blue-600 font-bold mt-0.5">•</span>
                      <span><strong>Check your expert emails</strong> - If using Expert Review strategy, make sure the emails match annotators in your data</span>
                    </li>
                    {processingPurpose === 'evaluate' && (
                      <li className="flex items-start gap-2">
                        <span className="text-blue-600 font-bold mt-0.5">•</span>
                        <span><strong>Consider "Prepare Data for Prompt Engineering" mode:</strong> If you only need to prepare data and don't require performance metrics, this mode might be more suitable.</span>
                      </li>
                    )}
                  </ul>
                </div>

                <div className="flex justify-center gap-4">
                  <Button
                    onClick={handleResetAfterNoData}
                    className="bg-blue-600 hover:bg-blue-700 gap-2"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Try Again with Different Settings
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* NEW: Data Preparation Results */}
          {showFlowDecision && processingPurpose === 'prepare' && !noValidDataError && (
            <>
              <Card className="shadow-xl border-0 bg-gradient-to-br from-green-50 to-emerald-50 ring-2 ring-green-200">
                <CardHeader className="text-center pb-6">
                  <div className="w-16 h-16 bg-white rounded-2xl mx-auto flex items-center justify-center mb-4 shadow-md">
                    <CheckCircle className="w-8 h-8 text-green-600" />
                  </div>
                  <CardTitle className="text-2xl font-bold text-slate-900">CSV Ready!</CardTitle>
                  <p className="text-slate-600 mt-2">Your formatted data file is ready to download.</p>
                </CardHeader>
                
                <CardContent className="space-y-6">
                  {summaryData?.filtering_funnel && (
                    <FilteringFunnel funnelData={summaryData.filtering_funnel} />
                  )}
                  <div className="text-center p-6 bg-white rounded-xl border-2 border-green-200">
                    <div className="text-4xl font-bold text-green-900 mb-2">
                      {currentJob?.total_posts || currentJob?.prompt_eng_records || 0}
                    </div>
                    <div className="text-sm text-slate-600 font-medium">
                      Records Exported
                    </div>
                  </div>

                  <div className="text-center p-4 bg-blue-50 border border-blue-200 rounded-xl">
                    <p className="text-sm text-blue-800">
                      <strong>ℹ️ Info:</strong> Generated single CSV with all qualifying data. No train/test split or metrics calculated.
                    </p>
                  </div>

                  <div className="flex justify-center gap-4">
                    <Button
                      onClick={resetFlow}
                      variant="outline"
                      className="gap-2"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Process Another File
                    </Button>
                  </div>
                </CardContent>
              </Card>
              
              {currentJob && <ExportOptions job={currentJob} />}
            </>
          )}

          {/* Existing: Performance Evaluation Results */}
          {showFlowDecision && processingPurpose === 'evaluate' && performanceMetrics && !noValidDataError && (
            <Card className="shadow-xl border-0 bg-gradient-to-br from-blue-50 to-indigo-50 ring-2 ring-blue-200">
              <CardHeader className="text-center pb-6">
                <div className="w-16 h-16 bg-white rounded-2xl mx-auto flex items-center justify-center mb-4 shadow-md">
                  <BarChart2 className="w-8 h-8 text-blue-600" />
                </div>
                <CardTitle className="text-2xl font-bold text-slate-900">Results Ready!</CardTitle>
                <p className="text-slate-600 mt-2">Your model performance has been analyzed. Choose your next step.</p>
              </CardHeader>
              
              <CardContent className="space-y-8">
                {summaryData?.filtering_funnel && (
                  <FilteringFunnel funnelData={summaryData.filtering_funnel} />
                )}
                <div className="text-center">
                  <div className="relative w-40 h-40 mx-auto">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadialBarChart 
                        innerRadius="70%" 
                        outerRadius="100%" 
                        data={f1Data} 
                        startAngle={90} 
                        endAngle={-270}
                        barSize={20}
                      >
                        <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                        <RadialBar background clockWise dataKey="value" cornerRadius={10} />
                      </RadialBarChart>
                    </ResponsiveContainer>
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                        <span className="text-4xl font-bold" style={{color: f1Data[0].fill}}>{f1Score}%</span>
                        <h3 className="text-lg font-semibold text-slate-700 -mt-1">F1 Score</h3>
                    </div>
                  </div>

                  <div className="flex justify-center gap-6 text-sm mt-4">
                    <div className="text-center">
                      <div className="font-semibold text-slate-900">{performanceMetrics.precision}%</div>
                      <div className="text-slate-500">Precision</div>
                    </div>
                    <div className="text-center">
                      <div className="font-semibold text-slate-900">{performanceMetrics.recall}%</div>
                      <div className="text-slate-500">Recall</div>
                    </div>
                    <div className="text-center">
                      <div className="font-semibold text-slate-900">{performanceMetrics.total_records}</div>
                      <div className="text-slate-500">Records</div>
                    </div>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div className="relative">
                    {f1Score >= userF1Threshold && (
                      <div className="absolute -top-3 -right-3 z-10 animate-bounce">
                        <div className="bg-green-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg flex items-center gap-1">
                          ⭐ RECOMMENDED
                        </div>
                      </div>
                    )}
                    <Card className={`cursor-pointer transition-all duration-300 hover:shadow-2xl transform hover:-translate-y-1 hover:scale-[1.02] ${
                      f1Score >= userF1Threshold 
                        ? 'ring-4 ring-green-400 bg-gradient-to-br from-green-50 to-emerald-50 shadow-2xl shadow-green-100/50' 
                        : 'hover:ring-2 hover:ring-blue-200 hover:shadow-xl'
                    }`} onClick={() => handleFlowChoice('direct')}>
                      <CardHeader className="pb-4">
                        <div className="flex items-center gap-3 mb-2">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-md ${
                            f1Score >= userF1Threshold ? 'bg-green-100' : 'bg-blue-100'
                          }`}>
                            <Send className={`w-6 h-6 ${f1Score >= userF1Threshold ? 'text-green-600' : 'text-blue-600'}`} />
                          </div>
                          <div>
                            <CardTitle className="text-lg">Quick Results</CardTitle>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <p className="text-slate-600 text-sm mb-4">Send results summary directly to stakeholders via Slack and finish.</p>
                        <div className="space-y-2 text-xs text-slate-500">
                          <div className="flex items-center gap-2">
                            <CheckCircle className="w-3 h-3" />
                            <span>Performance metrics summary</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <CheckCircle className="w-3 h-3" />
                            <span>Quick Slack notification</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <CheckCircle className="w-3 h-3" />
                            <span>CSV exports available</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  <div className="relative">
                    {f1Score < userF1Threshold && (
                      <div className="absolute -top-3 -right-3 z-10 animate-bounce">
                        <div className="bg-orange-600 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg flex items-center gap-1">
                          ⭐ RECOMMENDED
                        </div>
                      </div>
                    )}
                    <Card className={`cursor-pointer transition-all duration-300 hover:shadow-2xl transform hover:-translate-y-1 hover:scale-[1.02] ${
                      f1Score < userF1Threshold 
                        ? 'ring-4 ring-orange-400 bg-gradient-to-br from-orange-50 to-amber-50 shadow-2xl shadow-orange-100/50' 
                        : 'hover:ring-2 hover:ring-purple-200 hover:shadow-xl'
                    }`} onClick={() => handleFlowChoice('error-analysis')}>
                      <CardHeader className="pb-4">
                        <div className="flex items-center gap-3 mb-2">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center shadow-md ${
                            f1Score < userF1Threshold ? 'bg-orange-100' : 'bg-purple-100'
                          }`}>
                            <Wand2 className={`w-6 h-6 ${f1Score < userF1Threshold ? 'text-orange-600' : 'text-purple-600'}`} />
                          </div>
                          <div>
                            <CardTitle className="text-lg">Deep Analysis</CardTitle>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <p className="text-slate-600 text-sm mb-4">
                          Launch the analysis workbench for AI insights and Google Sheets integration. Best for model improvement.
                        </p>
                        <div className="space-y-2 text-xs text-slate-500">
                          <div className="flex items-center gap-2">
                            <CheckCircle className="w-3 h-3" />
                            <span>Detailed error breakdown</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <CheckCircle className="w-3 h-3" />
                            <span>AI-powered error analysis</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <CheckCircle className="w-3 h-3" />
                            <span>Google Sheet export with 4 datasets</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <CheckCircle className="w-3 h-3" />
                            <span>Actionable improvement recommendations</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </div>

                <div className={`text-center p-4 rounded-xl ${
                  f1Score >= userF1Threshold ?
                    'bg-green-100 text-green-800 border-2 border-green-300' :
                    f1Score >= 70 ?
                        'bg-amber-100 text-amber-800 border-2 border-amber-300' :
                        'bg-red-100 text-red-800 border-2 border-red-300'
                }`}>
                  <p className="font-medium text-base">
                    {f1Score >= userF1Threshold ?
                      '🎉 Excellent performance! Your model is working great.' :
                      f1Score >= 70 ?
                        '📊 Good performance with room for improvement.' :
                        '🔍 Performance needs attention - deep analysis recommended.'
                    }
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {!showFlowDecision && !processing && !currentJob && !noValidDataError && (
            <div className="space-y-6 upload-zone">
              <ProjectUploadZone
                dataFile={dataFile}
                configFile={configFile}
                onDataFileChange={handleDataFileChange}
                setConfigFile={setConfigFile}
                xmlContent={xmlContent}
                setXmlContent={handleXmlContentChange}
                configMode={configMode}
                setConfigMode={setConfigMode}
                showConfigLibrary={true}
                onOpenLibrary={() => setIsLibraryOpen(true)} 
              />

              {/* NEW: Purpose Selection Card */}
              <Card className="shadow-md border-0 bg-white hover:shadow-lg transition-all duration-200">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-xl font-bold text-slate-900">
                      What do you want to do?
                    </CardTitle>
                    <InfoTooltip 
                      content="Choose your goal: Evaluate existing model predictions or prepare data for prompt engineering without metrics."
                    />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 gap-4">
                    <button
                      onClick={() => setProcessingPurpose('evaluate')}
                      className={`p-6 border-2 rounded-xl text-left transition-all hover:shadow-md ${
                        processingPurpose === 'evaluate'
                          ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-200'
                          : 'border-slate-200 hover:border-blue-300'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="text-3xl">📊</span>
                        <div className="flex-1">
                          <div className="font-semibold text-slate-900 mb-2 flex items-center gap-2">
                            Evaluate Model Performance
                            {processingPurpose === 'evaluate' && (
                              <Check className="w-4 h-4 text-blue-600" />
                            )}
                          </div>
                          <div className="text-sm text-slate-600">
                            Calculate F1, Precision, Recall metrics by comparing model predictions against human annotations.
                          </div>
                          <div className="mt-3 text-xs text-slate-500">
                            ✓ Requires both golden annotations & model predictions.
                          </div>
                        </div>
                      </div>
                    </button>

                    <button
                      onClick={() => setProcessingPurpose('prepare')}
                      className={`p-6 border-2 rounded-xl text-left transition-all hover:shadow-md ${
                        processingPurpose === 'prepare'
                          ? 'border-green-500 bg-green-50 ring-2 ring-green-200'
                          : 'border-slate-200 hover:border-green-300'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="text-3xl">📝</span>
                        <div className="flex-1">
                          <div className="font-semibold text-slate-900 mb-2 flex items-center gap-2">
                            Prepare Data for Prompt Engineering
                            {processingPurpose === 'prepare' && (
                              <Check className="w-4 h-4 text-green-600" />
                            )}
                          </div>
                          <div className="text-sm text-slate-600">
                            Generate clean CSV for prompt engineering without calculating metrics. No train/test split.
                          </div>
                          <div className="mt-3 text-xs text-slate-500">
                            ✓ Works with annotations only, no predictions needed.
                          </div>
                        </div>
                      </div>
                    </button>
                  </div>
                </CardContent>
              </Card>

              <div className="config-section">
                <ProcessingConfiguration
                  excludedEmails={excludedEmails}
                  setExcludedEmails={setExcludedEmails}
                  availableColumns={availableColumns}
                  promptEngColumns={promptEngColumns}
                  setPromptEngColumns={setPromptEngColumns}
                  databaseExportColumns={databaseExportColumns}
                  setDatabaseExportColumns={setDatabaseExportColumns}
                  taskType={taskType}
                  setTaskType={setTaskType}
                  primaryField={primaryField}
                  setPrimaryField={setPrimaryField}
                  goldenStrategy={goldenStrategy}
                  setGoldenStrategy={setGoldenStrategy}
                  minHumanAnnotations={minHumanAnnotations}
                  setMinHumanAnnotations={setMinHumanAnnotations}
                  filterByGoldenValue={filterByGoldenValue}
                  setFilterByGoldenValue={setFilterByGoldenValue}
                  excludeSkipped={excludeSkipped}
                  setExcludeSkipped={setExcludeSkipped}
                  expertEmails={expertEmails}
                  setExpertEmails={setExpertEmails}
                  toleranceThreshold={toleranceThreshold}
                  setToleranceThreshold={setToleranceThreshold}
                  processingPurpose={processingPurpose} 
                />
              </div>

              {/* NEW: Save to History Option */}
              <Card className="shadow-md border-0 bg-white hover:shadow-lg transition-all duration-200">
                <CardContent className="p-6">
                  <div className="flex items-center space-x-3">
                    <Checkbox
                      id="save-to-history"
                      checked={saveToHistory}
                      onCheckedChange={setSaveToHistory}
                    />
                    <div className="flex-1">
                      <Label
                        htmlFor="save-to-history"
                        className="text-sm font-semibold text-slate-700 cursor-pointer flex items-center gap-2"
                      >
                        Save processing job to history
                        <InfoTooltip 
                          content="Save job to Job History page for later access and comparison. Disable for quick one-off tests. CSV exports are always generated."
                        />
                      </Label>
                      <p className="text-xs text-slate-500 mt-1">
                        {saveToHistory 
                          ? "✓ Job will be saved and accessible from Job History" 
                          : "⚠ Job will not be saved after processing (exports will still be generated)"
                        }
                      </p>
                    </div>
                    <Badge variant={saveToHistory ? "default" : "outline"} className="ml-auto">
                      {saveToHistory ? "Saving" : "Not Saving"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <div className="text-center process-button">
                <Button
                  size="lg"
                  onClick={startProcessing}
                  disabled={!dataFile || (configMode === 'upload' && !configFile) || (configMode === 'paste' && !xmlContent) || (configMode === 'library' && !xmlContent) || processing}
                  className="bg-blue-600 hover:bg-blue-700 shadow-md hover:shadow-lg transition-all duration-200 px-8 py-3 hover:-translate-y-0.5"
                >
                  {processing ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 mr-2" />
                      Process Files
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}

          {(processing || (currentJob && !showFlowDecision && !noValidDataError)) && (
            <>
              {/* If not saving to history, currentJob.id might be 'temp-...' */}
              <ProcessingStatus 
                job={currentJob || { status: 'processing', filename: dataFile?.name || 'Loading...' }} 
                onReset={resetFlow} 
              />
              {!processing && currentJob && !showFlowDecision && (
                <>
                  {summaryData?.filtering_funnel && (
                    <FilteringFunnel funnelData={summaryData.filtering_funnel} />
                  )}
                  {previewData && <DataPreview data={previewData} />}
                  {summaryData && <SummaryLogDisplay summaryStats={summaryData} />}
                  
                  {/* ExportOptions is available if job is completed, regardless of history saving */}
                  {currentJob?.status?.startsWith("completed") && <ExportOptions job={currentJob} />}
                </>
              )}
            </>
          )}
        </div>

        <ConfigLibraryDialog
          open={isLibraryOpen}
          onOpenChange={setIsLibraryOpen}
          onSelectConfig={handleConfigSelect} 
        />
      </div>
    </div>
  );
}
