
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, Database, Code, FileSpreadsheet } from "lucide-react";

export default function ExportOptions({ job }) {
  // 🎯 DEBUG: Log what we received
  console.log('📥 ExportOptions received job:', {
    id: job?.id,
    purpose: job?.processing_purpose,
    prompt_eng_url: job?.prompt_eng_url,
    prompt_eng_records: job?.prompt_eng_records,
    csv_export_url: job?.csv_export_url,
    train_prompt_eng_url: job?.train_prompt_eng_url,
    test_prompt_eng_url: job?.test_prompt_eng_url,
  });

  const handleDownload = (url, filename) => {
    if (!url) {
      alert("Download URL not available. The file might still be uploading or an error occurred.");
      return;
    }
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 🎯 Show what buttons would render
  const hasPromptEngUrl = job?.prompt_eng_url && job?.processing_purpose === 'prepare';
  const hasCsvUrl = job?.csv_export_url;
  const hasTrainPromptEngUrl = job?.train_prompt_eng_url && job?.processing_purpose !== 'prepare';
  const hasTestPromptEngUrl = job?.test_prompt_eng_url && job?.processing_purpose !== 'prepare';

  console.log('📥 Buttons to show:', {
    promptEngButton: hasPromptEngUrl,
    databaseButton: hasCsvUrl,
    trainPromptEngButton: hasTrainPromptEngUrl,
    testPromptEngButton: hasTestPromptEngUrl
  });

  const noButtonsToShow = !hasPromptEngUrl && !hasCsvUrl && !hasTrainPromptEngUrl && !hasTestPromptEngUrl;

  return (
    <Card className="shadow-md border-0 bg-white hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
            <FileSpreadsheet className="w-4 h-4 text-green-600" />
          </div>
          <div>
            <CardTitle className="text-xl font-bold text-green-900">
              Exports Ready!
            </CardTitle>
            <p className="text-green-700 mt-1">
              {job.processing_purpose === 'prepare' ? 
                'Download your formatted data file' : 
                'Download your processed data files with stratified train/test splits'
              }
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* 🎯 DEBUG: Show current state */}
        {noButtonsToShow && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800">
            ⚠️ Waiting for export files...
            {job?.processing_purpose === 'prepare' ? (
              <span> (prompt_eng_url: {job?.prompt_eng_url || 'missing'})</span>
            ) : (
              <span> (train/test URLs: {job?.train_prompt_eng_url || 'missing'}/{job?.test_prompt_eng_url || 'missing'})</span>
            )}
            
          </div>
        )}

        {/* Split Information */}
        {job.split_method && job.processing_purpose !== 'prepare' && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
            <h4 className="font-medium text-blue-800 text-sm mb-1">Split Method Applied:</h4>
            <p className="text-xs text-blue-700">{job.split_method}</p>
            {job.train_records && job.test_records && (
              <div className="flex gap-4 mt-2 text-xs text-blue-600">
                <span>Train: {job.train_records} records</span>
                <span>Test: {job.test_records} records</span>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {job.csv_export_url && (
            <Button 
              size="lg" 
              className="bg-blue-600 hover:bg-blue-700 shadow-md hover:shadow-lg h-auto py-3 transition-transform hover:-translate-y-0.5"
              onClick={() => handleDownload(job.csv_export_url, `${job.filename}_database_export.csv`)}
            >
                <Database className="w-5 h-5 mr-2" />
                Database CSV
            </Button>
          )}

          {/* Single Prompt Eng CSV for data preparation mode */}
          {job.prompt_eng_url && job.processing_purpose === 'prepare' && (
            <Button 
              size="lg" 
              className="bg-green-600 hover:bg-green-700 shadow-md hover:shadow-lg h-auto py-3 transition-transform hover:-translate-y-0.5"
              onClick={() => handleDownload(job.prompt_eng_url, `${job.filename}_prompt_eng.csv`)}
            >
                <Code className="w-5 h-5 mr-2" />
                Prompt Eng CSV ({job.prompt_eng_records || 0} records)
            </Button>
          )}

          {/* Train/Test split CSVs for evaluate mode */}
          {job.train_prompt_eng_url && job.processing_purpose !== 'prepare' && (
            <Button 
              size="lg" 
              variant="outline" 
              className="bg-white border-green-200 hover:bg-green-50 shadow-md hover:shadow-lg h-auto py-3 transition-transform hover:-translate-y-0.5"
              onClick={() => handleDownload(job.train_prompt_eng_url, `${job.filename}_train_prompt_eng.csv`)}
            >
                <Code className="w-5 h-5 mr-2 text-green-600" />
                Train CSV (75%)
            </Button>
          )}

          {job.test_prompt_eng_url && job.processing_purpose !== 'prepare' && (
            <Button 
              size="lg" 
              variant="outline" 
              className="bg-white border-purple-200 hover:bg-purple-50 shadow-md hover:shadow-lg h-auto py-3 transition-transform hover:-translate-y-0.5"
              onClick={() => handleDownload(job.test_prompt_eng_url, `${job.filename}_test_prompt_eng.csv`)}
            >
                <Code className="w-5 h-5 mr-2 text-purple-600" />
                Test CSV (25%)
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
