
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { CheckCircle, AlertCircle, Loader2, RefreshCw, FileText, Database, Star, Info } from "lucide-react"; // Added Info

export default function ProcessingStatus({ job, onReset, noValidDataError, handleResetAfterNoData }) { // Added new props
  const getStatusIcon = () => {
    switch (job.status) {
      case "completed":
      case "completed_without_file_history":
        return <CheckCircle className="w-6 h-6 text-green-500" />;
      case "error":
        return <AlertCircle className="w-6 h-6 text-red-500" />;
      case "uploading_files":
      case "uploading_analysis":
      case "generating_exports":
      case "processing_data":
      case "validating":
      case "uploaded":
        return <Loader2 className="w-6 h-6 text-blue-500 animate-spin" />;
      default:
        return <Loader2 className="w-6 h-6 text-blue-500 animate-spin" />;
    }
  };

  const getStatusColor = () => {
    switch (job.status) {
      case "completed":
        return "bg-green-100 text-green-800 border-green-200";
      case "completed_without_file_history":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "error":
        return "bg-red-100 text-red-800 border-red-200";
      case "uploading_files":
      case "uploading_analysis":
      case "generating_exports":
      case "processing_data":
      case "validating":
      case "uploaded":
        return "bg-blue-100 text-blue-800 border-blue-200";
      default:
        return "bg-blue-100 text-blue-800 border-blue-200";
    }
  };

  const getProgressValue = () => {
    switch (job.status) {
      case "uploaded": return 10;
      case "validating": return 30;
      case "processing_data": return 50;
      case "generating_exports": return 70;
      case "uploading_analysis": return 80;
      case "uploading_files": return 90;
      case "completed": return 100;
      case "completed_without_file_history": return 100;
      case "error": return 0;
      default: return 5;
    }
  };

  const getStatusDisplayText = (status) => {
    switch (status) {
      case "completed_without_file_history": return "COMPLETED (LIMITED HISTORY)";
      case "uploading_files": return "SAVING SOURCE FILES";
      case "uploading_analysis": return "SAVING ANALYSIS DATA";
      case "processing_data": return "PROCESSING DATA";
      case "generating_exports": return "GENERATING EXPORTS";
      default: return status.replace('_', ' ').toUpperCase();
    }
  };

  return (
    <Card className="shadow-md border-0 bg-white hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {getStatusIcon()}
            <div>
              <CardTitle className="text-xl font-bold text-slate-900">
                {job.filename}
              </CardTitle>
              <p className="text-slate-600 mt-1">
                Processing Status
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* Only show general badge if no specific data error */}
            {!noValidDataError && (
              <Badge className={`${getStatusColor()} border font-medium px-3 py-1`}>
                {getStatusDisplayText(job.status)}
              </Badge>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={onReset}
              className="text-slate-600 transition-transform hover:-translate-y-px"
            >
              <RefreshCw className="w-4 h-4 mr-1" />
              New File
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Progress Bar - hidden if noValidDataError is active */}
        {job.status !== "error" && !noValidDataError && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600 font-medium">{getStatusDisplayText(job.status)}</span>
              <span className="font-medium text-slate-900">{getProgressValue()}%</span>
            </div>
            <Progress value={getProgressValue()} className="h-3" />
          </div>
        )}

        {/* NEW: No Valid Data Error Card */}
        {noValidDataError && (
          <Card className="shadow-xl border-0 bg-gradient-to-br from-amber-50 to-orange-50 ring-2 ring-amber-300">
            <CardHeader className="text-center pb-6">
              <div className="w-16 h-16 bg-amber-100 rounded-2xl mx-auto flex items-center justify-center mb-4 shadow-md">
                <AlertCircle className="w-8 h-8 text-amber-600" />
              </div>
              <CardTitle className="text-2xl font-bold text-slate-900">No Valid Data Found</CardTitle>
              <p className="text-slate-600 mt-2">Unable to calculate performance metrics with current data.</p>
            </CardHeader>

            <CardContent className="space-y-6">
              <div className="bg-white rounded-xl p-6 border-2 border-amber-200">
                <h3 className="font-semibold text-amber-900 mb-4 flex items-center gap-2">
                  <Info className="w-5 h-5" />
                  What Happened
                </h3>
                <div className="space-y-3 text-sm text-slate-700">
                  <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                    <span className="font-medium">Total Posts in File:</span>
                    <Badge variant="outline" className="text-base">{noValidDataError.totalPosts}</Badge>
                  </div>
                  
                  {noValidDataError.noCompletedAnnotations > 0 && (
                    <div className="flex justify-between items-center p-3 bg-orange-50 rounded-lg border border-orange-200">
                      <span className="font-medium">Posts with Only Drafts (No Completed Annotations):</span>
                      <Badge className="bg-orange-600 text-white text-base">{noValidDataError.noCompletedAnnotations}</Badge>
                    </div>
                  )}
                  
                  {noValidDataError.filteredByMinAnnotations > 0 && (
                    <div className="flex justify-between items-center p-3 bg-amber-50 rounded-lg border border-amber-200">
                      <span className="font-medium">Posts Filtered by Min Annotations:</span>
                      <Badge className="bg-amber-600 text-white text-base">{noValidDataError.filteredByMinAnnotations}</Badge>
                    </div>
                  )}
                  
                  {noValidDataError.filteredByTaggable > 0 && (
                    <div className="flex justify-between items-center p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                      <span className="font-medium">Posts Filtered by Taggable Field:</span>
                      <Badge className="bg-yellow-600 text-white text-base">{noValidDataError.filteredByTaggable}</Badge>
                    </div>
                  )}
                  
                  <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                    <span className="font-medium">Posts with Golden Annotations:</span>
                    <Badge className="bg-blue-600 text-white text-base">{noValidDataError.withGolden}</Badge>
                  </div>
                  
                  <div className="flex justify-between items-center p-3 bg-purple-50 rounded-lg">
                    <span className="font-medium">Posts with Model Predictions:</span>
                    <Badge className="bg-purple-600 text-white text-base">{noValidDataError.withModel}</Badge>
                  </div>
                  
                  <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg border-2 border-red-300">
                    <span className="font-medium">Posts with BOTH (Required for Evaluation):</span>
                    <Badge className="bg-red-600 text-white text-base">{noValidDataError.withBoth}</Badge>
                  </div>
                </div>
                <div className="mt-4 p-3 bg-red-50 border-2 border-red-200 rounded-lg">
                  <p className="text-sm text-red-800">
                    <strong>⚠️ Problem:</strong> {noValidDataError.reason}
                  </p>
                </div>
              </div>

              <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-6">
                <h3 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
                  <CheckCircle className="w-5 h-5" />
                  How to Fix This
                </h3>
                <ul className="space-y-2 text-sm text-blue-800">
                  {noValidDataError.noCompletedAnnotations > 0 && (
                    <li className="flex items-start gap-2 p-2 bg-blue-100 rounded">
                      <span className="text-blue-600 font-bold mt-0.5">•</span>
                      <span><strong>{noValidDataError.noCompletedAnnotations} posts have only drafts</strong> - Complete the annotations in HumanSignal before exporting, or ask your team to finish reviewing drafts.</span>
                    </li>
                  )}
                  {noValidDataError.filteredByMinAnnotations > 0 && (
                    <li className="flex items-start gap-2 p-2 bg-blue-100 rounded">
                      <span className="text-blue-600 font-bold mt-0.5">•</span>
                      <span><strong>{noValidDataError.filteredByMinAnnotations} posts don't meet minimum annotation requirement</strong> - Lower "Minimum Human Reviews" in Quality Filters (currently requires {noValidDataError.minRequired || 'multiple'} reviews per post).</span>
                    </li>
                  )}
                  {noValidDataError.filteredByTaggable > 0 && (
                    <li className="flex items-start gap-2 p-2 bg-blue-100 rounded">
                      <span className="text-blue-600 font-bold mt-0.5">•</span>
                      <span><strong>{noValidDataError.filteredByTaggable} posts filtered by taggable field</strong> - Your data has a "taggable_post" field. Posts where annotators chose "No" options are automatically excluded. Check if most annotations marked posts as "No - Missing information" or other "No" options.</span>
                    </li>
                  )}
                  {noValidDataError.withGolden === 0 && noValidDataError.withModel === 0 && (
                    <li className="flex items-start gap-2 p-2 bg-blue-100 rounded">
                      <span className="text-blue-600 font-bold mt-0.5">•</span>
                      <span><strong>Check Bot/Model Emails in Advanced Settings</strong> - Make sure you haven't accidentally added human annotator emails to the exclusion list. For "Generate CSV" mode, this field should typically be empty unless you have actual bot predictions.</span>
                    </li>
                  )}
                  {noValidDataError.withBoth === 0 && noValidDataError.withGolden > 0 && noValidDataError.withModel === 0 && (
                    <li className="flex items-start gap-2 p-2 bg-blue-100 rounded">
                      <span className="text-blue-600 font-bold mt-0.5">•</span>
                      <span><strong>Check Model Email Addresses</strong> - Your data has {noValidDataError.withGolden} posts with human annotations but 0 model predictions. Verify the bot/model email addresses in your configuration match the actual annotator emails in your data.</span>
                    </li>
                  )}
                  {noValidDataError.withBoth === 0 && noValidDataError.withModel > 0 && noValidDataError.withGolden === 0 && (
                    <li className="flex items-start gap-2 p-2 bg-blue-100 rounded">
                      <span className="text-blue-600 font-bold mt-0.5">•</span>
                      <span><strong>Check Golden Annotation Strategy</strong> - Your data has {noValidDataError.withModel} model predictions but no valid golden annotations. Try changing to "First Accepted" strategy or lowering the minimum human annotations requirement.</span>
                    </li>
                  )}
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold mt-0.5">•</span>
                    <span><strong>Lower minimum annotations requirement</strong> - Current setting might be higher than actual annotations per post</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold mt-0.5">•</span>
                    <span><strong>Change golden annotation strategy</strong> - Try "First Accepted" instead of "Majority Vote" or "Expert Review"</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold mt-0.5">•</span>
                    <span><strong>Remove the golden value filter</strong> - If filtering by a specific value, try removing it</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 font-bold mt-0.5">•</span>
                    <span><strong>Check expert emails</strong> - If using Expert Review, ensure emails match annotators in your data</span>
                  </li>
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

        {/* Existing General Error/Warning Message - hidden if noValidDataError is active */}
        {(!noValidDataError && (job.status === "error" || job.status === "completed_without_file_history" || (job.error_message && job.error_message.includes('⚠')))) && (
          <div className={`${
            job.status === "error" ? "bg-red-50 border-red-200" :
            "bg-yellow-50 border-yellow-200"
          } border rounded-xl p-4`}>
            <div className="flex items-start gap-3">
              <AlertCircle className={`w-5 h-5 ${
                job.status === "error" ? "text-red-500" : "text-yellow-500"
              } flex-shrink-0 mt-0.5`} />
              <div>
                <h4 className={`font-semibold ${
                  job.status === "error" ? "text-red-800" : "text-yellow-800"
                } mb-1`}>
                  {job.status === "error" ? "Processing Failed" :
                   job.error_message?.includes('⚠') ? "Processing Completed with Minor Issues" :
                   "Processing Completed with Warnings"}
                </h4>
                <p className={`${
                  job.status === "error" ? "text-red-700" : "text-yellow-700"
                } text-sm leading-relaxed`}>
                  {job.error_message ||
                   (job.status === "error" ? 'An unknown error occurred during processing.' :
                    'Processing completed but some file operations failed.')}
                </p>

                {/* Add helpful context if it's a timeout issue */}
                {(job.error_message?.includes('timeout') || job.error_message?.includes('backup')) && (
                  <div className="mt-3 bg-blue-50 border border-blue-200 rounded p-3">
                    <p className="text-xs text-blue-800">
                      <strong>ℹ️ What happened:</strong> Your data was processed successfully and all CSV exports were generated.
                      However, saving the source files to history failed due to a temporary database timeout.
                      This doesn't affect your results - all your processed data is ready to download.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Existing Statistics - hidden if noValidDataError is active */}
        {(!noValidDataError && (job.total_posts || job.golden_annotations)) && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center p-4 bg-slate-50 rounded-xl">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900">
                {job.total_posts || 0}
              </div>
              <div className="text-sm text-slate-600 font-medium">
                Total Posts
              </div>
            </div>

            <div className="text-center p-4 bg-slate-50 rounded-xl">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                <Database className="w-5 h-5 text-purple-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900">
                {job.processed_posts || 0}
              </div>
              <div className="text-sm text-slate-600 font-medium">
                Processed
              </div>
            </div>

            <div className="text-center p-4 bg-slate-50 rounded-xl">
              <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                <Star className="w-5 h-5 text-yellow-600" />
              </div>
              <div className="text-2xl font-bold text-slate-900">
                {job.golden_annotations || 0}
              </div>
              <div className="text-sm text-slate-600 font-medium">
                Golden Annotations
              </div>
            </div>
          </div>
        )}

        {/* Existing Validation Results - hidden if noValidDataError is active */}
        {(!noValidDataError && job.validation_results) && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
            <h4 className="font-semibold text-blue-800 mb-2">Validation Summary</h4>
            <div className="text-sm text-blue-700 space-y-1">
              <p>• JSON structure validation passed</p>
              <p>• Annotation fields extracted successfully</p>
              <p>• Golden annotations identified and prioritized</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
