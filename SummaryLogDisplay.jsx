import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BarChart3, Users, Clock, CheckCircle, XCircle, AlertTriangle, TrendingUp, Wand2, Info, Target, Tags } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";

export default function SummaryLogDisplay({ summaryStats }) {
  const navigate = useNavigate();

  if (!summaryStats || Object.keys(summaryStats).length === 0) return null;

  const avgTimePerAnnotator = summaryStats.avg_time_per_annotator || {};
  const annotatorEntries = Object.entries(avgTimePerAnnotator);
  const performanceMetrics = summaryStats.performance_metrics;
  const errorAnalysis = summaryStats.error_analysis;
  const taskType = performanceMetrics?.task_type || 'binary';

  const handleErrorAnalysisExport = () => {
    if (errorAnalysis) {
      sessionStorage.setItem('analysisData', JSON.stringify(errorAnalysis));
      navigate(createPageUrl('DataAnalysis'));
    }
  };

  // Check if we have meaningful data to display
  const hasValidData = (summaryStats.posts_with_golden && summaryStats.posts_with_golden > 0) || 
                       (summaryStats.total_annotations && summaryStats.total_annotations > 0);

  // Check evaluation method
  const isToleranceBased = performanceMetrics?.evaluation_method === 'tolerance_based';
  const hasPerClassMetrics = performanceMetrics?.per_class_metrics && 
                            Object.keys(performanceMetrics.per_class_metrics).length > 0;
  const hasPerLabelMetrics = performanceMetrics?.per_label_metrics && 
                            Object.keys(performanceMetrics.per_label_metrics).length > 0;

  // Task type display helper
  const getTaskTypeDisplay = () => {
    const taskTypeMap = {
      'binary': 'Binary Classification',
      'multiclass': 'Multi-Class Classification',
      'multiclass_sentiment': 'Sentiment Analysis (Multi-Class)',
      'multilabel': 'Multi-Label Classification',
      'extraction': 'Information Extraction'
    };
    return taskTypeMap[taskType] || taskType;
  };

  return (
    <Card className="shadow-md border-0 bg-white hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center">
              <BarChart3 className="w-4 h-4 text-indigo-600" />
            </div>
            <div>
              <CardTitle className="text-xl font-bold text-slate-900">Processing Summary</CardTitle>
              <p className="text-slate-600 mt-1">Detailed statistics from your data processing</p>
            </div>
          </div>
          <Badge className="bg-blue-100 text-blue-800 border-blue-200">
            <Target className="w-3 h-3 mr-1" />
            {getTaskTypeDisplay()}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Warning if no valid data */}
        {!hasValidData && (
          <div className="bg-amber-50 border-2 border-amber-200 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="font-semibold text-amber-800 mb-1">Limited Data Available</h4>
                <p className="text-sm text-amber-700">
                  No posts met the configured criteria or had golden annotations. Consider adjusting your configuration settings.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Only show metrics sections if we have valid data */}
        {hasValidData && (
          <>
            {/* Stratified Split Information */}
            {summaryStats.split_method && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <h3 className="text-lg font-semibold text-blue-900 mb-2 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-blue-600" />
                  Advanced Dataset Split
                </h3>
                <p className="text-sm text-blue-800 mb-3">{summaryStats.split_method}</p>
                
                {summaryStats.bucket_stats && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {Object.entries(summaryStats.bucket_stats).map(([bucketName, stats]) => (
                      <div key={bucketName} className="bg-white rounded-lg p-3 text-center">
                        <div className="text-sm font-semibold text-slate-700 mb-1">
                          {bucketName.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                        </div>
                        <div className="text-xs text-slate-600">
                          <div>Total: {stats.total}</div>
                          <div>Train: {stats.train} (75%)</div>
                          <div>Test: {stats.test} (25%)</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                
                <div className="mt-3 text-xs text-blue-600">
                  <p>✓ Prevents overfitting by ensuring balanced representation of all error types in both train and test sets</p>
                </div>
              </div>
            )}

            {/* Performance Metrics Section */}
            {performanceMetrics && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-green-600" />
                    Model Performance
                  </h3>
                  {isToleranceBased && (
                    <Badge className="bg-purple-100 text-purple-800 border-purple-200">
                      <Info className="w-3 h-3 mr-1" />
                      Tolerance-Based Evaluation
                    </Badge>
                  )}
                </div>

                {/* Main Metrics Grid - Adapt based on task type */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div className={`text-center p-4 rounded-xl ${
                    performanceMetrics.f1 >= 90 ? 'bg-green-50' : 'bg-red-50'
                  }`}>
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center mx-auto mb-3 ${
                      performanceMetrics.f1 >= 90 ? 'bg-green-100' : 'bg-red-100'
                    }`}>
                      <TrendingUp className={`w-5 h-5 ${
                        performanceMetrics.f1 >= 90 ? 'text-green-600' : 'text-red-600'
                      }`} />
                    </div>
                    <div className={`text-2xl font-bold ${
                      performanceMetrics.f1 >= 90 ? 'text-green-900' : 'text-red-900'
                    }`}>
                      {performanceMetrics.f1}%
                    </div>
                    <div className="text-sm text-slate-600 font-medium">
                      {isToleranceBased ? 'Macro F1' : hasPerClassMetrics ? 'Macro F1' : 'F1 Score'}
                    </div>
                  </div>

                  <div className="text-center p-4 bg-blue-50 rounded-xl">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                      <CheckCircle className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="text-2xl font-bold text-slate-900">
                      {performanceMetrics.precision}%
                    </div>
                    <div className="text-sm text-slate-600 font-medium">
                      {isToleranceBased ? 'Macro Precision' : hasPerClassMetrics ? 'Macro Precision' : 'Precision'}
                    </div>
                  </div>

                  <div className="text-center p-4 bg-purple-50 rounded-xl">
                    <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                      <Users className="w-5 h-5 text-purple-600" />
                    </div>
                    <div className="text-2xl font-bold text-slate-900">
                      {performanceMetrics.recall}%
                    </div>
                    <div className="text-sm text-slate-600 font-medium">
                      {isToleranceBased ? 'Macro Recall' : hasPerClassMetrics ? 'Macro Recall' : 'Recall'}
                    </div>
                  </div>

                  <div className="text-center p-4 bg-amber-50 rounded-xl">
                    <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                      <BarChart3 className="w-5 h-5 text-amber-600" />
                    </div>
                    <div className="text-2xl font-bold text-slate-900">
                      {performanceMetrics.total_records}
                    </div>
                    <div className="text-sm text-slate-600 font-medium">Total Records</div>
                  </div>
                </div>

                {/* Tolerance-Based Details */}
                {isToleranceBased && (
                  <div className="bg-purple-50 border border-purple-200 rounded-xl p-4 mb-4">
                    <h4 className="font-semibold text-purple-900 mb-3 flex items-center gap-2">
                      <Info className="w-4 h-4" />
                      Tolerance-Based Evaluation Details
                    </h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-purple-700 font-medium">Tolerance Threshold:</span>
                        <span className="ml-2 text-purple-900">{performanceMetrics.tolerance_threshold}</span>
                      </div>
                      <div>
                        <span className="text-purple-700 font-medium">Acceptable Predictions:</span>
                        <span className="ml-2 text-purple-900">
                          {performanceMetrics.records_with_acceptable_predictions} / {performanceMetrics.total_records}
                        </span>
                      </div>
                      <div>
                        <span className="text-purple-700 font-medium">Weighted F1:</span>
                        <span className="ml-2 text-purple-900">{performanceMetrics.weighted_f1}%</span>
                      </div>
                      <div>
                        <span className="text-purple-700 font-medium">Accuracy:</span>
                        <span className="ml-2 text-purple-900">{performanceMetrics.accuracy}%</span>
                      </div>
                    </div>
                    <p className="text-xs text-purple-600 mt-3">
                      ℹ️ Posts near sentiment boundaries (e.g., avg_sentiment = 2.2) accept multiple classes within tolerance.
                    </p>
                  </div>
                )}

                {/* Per-Class Metrics for Multiclass */}
                {hasPerClassMetrics && (
                  <div className="bg-slate-50 rounded-xl p-4 mb-4">
                    <h4 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                      <Target className="w-4 h-4 text-slate-600" />
                      Per-Class Performance
                    </h4>
                    <div className="grid gap-3">
                      {Object.entries(performanceMetrics.per_class_metrics).map(([className, metrics]) => (
                        <div key={className} className="bg-white rounded-lg p-4 border border-slate-200">
                          <div className="flex items-center justify-between mb-3">
                            <h5 className="font-semibold text-slate-900 flex items-center gap-2">
                              {className}
                              {metrics.class_value !== undefined && (
                                <Badge variant="outline" className="text-xs">
                                  Value: {metrics.class_value}
                                </Badge>
                              )}
                            </h5>
                            <Badge variant="outline">{metrics.support} posts</Badge>
                          </div>
                          <div className="grid grid-cols-3 gap-4 text-sm mb-3">
                            <div>
                              <div className="text-slate-600 text-xs mb-1">Precision</div>
                              <div className="flex items-center gap-2">
                                <Progress value={metrics.precision} className="h-2" />
                                <span className="text-lg font-bold text-slate-900 min-w-[45px]">
                                  {metrics.precision}%
                                </span>
                              </div>
                            </div>
                            <div>
                              <div className="text-slate-600 text-xs mb-1">Recall</div>
                              <div className="flex items-center gap-2">
                                <Progress value={metrics.recall} className="h-2" />
                                <span className="text-lg font-bold text-slate-900 min-w-[45px]">
                                  {metrics.recall}%
                                </span>
                              </div>
                            </div>
                            <div>
                              <div className="text-slate-600 text-xs mb-1">F1 Score</div>
                              <div className="flex items-center gap-2">
                                <Progress value={metrics.f1} className="h-2" />
                                <span className="text-lg font-bold text-slate-900 min-w-[45px]">
                                  {metrics.f1}%
                                </span>
                              </div>
                            </div>
                          </div>
                          {metrics.tp !== undefined && (
                            <div className="pt-3 border-t border-slate-200 flex gap-4 text-xs text-slate-600">
                              <span className="flex items-center gap-1">
                                <span className="w-2 h-2 rounded-full bg-green-500"></span>
                                TP: {metrics.tp}
                              </span>
                              <span className="flex items-center gap-1">
                                <span className="w-2 h-2 rounded-full bg-red-500"></span>
                                FP: {metrics.fp}
                              </span>
                              <span className="flex items-center gap-1">
                                <span className="w-2 h-2 rounded-full bg-orange-500"></span>
                                FN: {metrics.fn}
                              </span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Per-Label Metrics for Multilabel */}
                {hasPerLabelMetrics && (
                  <div className="bg-slate-50 rounded-xl p-4 mb-4">
                    <h4 className="font-semibold text-slate-800 mb-3 flex items-center gap-2">
                      <Tags className="w-4 h-4 text-slate-600" />
                      Per-Label Performance
                    </h4>
                    <div className="grid gap-3">
                      {Object.entries(performanceMetrics.per_label_metrics).map(([labelName, metrics]) => (
                        <div key={labelName} className="bg-white rounded-lg p-4 border border-slate-200">
                          <div className="flex items-center justify-between mb-3">
                            <h5 className="font-semibold text-slate-900">{labelName}</h5>
                            <Badge variant="outline">{metrics.support} occurrences</Badge>
                          </div>
                          <div className="grid grid-cols-3 gap-4 text-sm mb-3">
                            <div>
                              <div className="text-slate-600 text-xs mb-1">Precision</div>
                              <div className="flex items-center gap-2">
                                <Progress value={metrics.precision} className="h-2" />
                                <span className="text-lg font-bold text-slate-900 min-w-[45px]">
                                  {metrics.precision}%
                                </span>
                              </div>
                            </div>
                            <div>
                              <div className="text-slate-600 text-xs mb-1">Recall</div>
                              <div className="flex items-center gap-2">
                                <Progress value={metrics.recall} className="h-2" />
                                <span className="text-lg font-bold text-slate-900 min-w-[45px]">
                                  {metrics.recall}%
                                </span>
                              </div>
                            </div>
                            <div>
                              <div className="text-slate-600 text-xs mb-1">F1 Score</div>
                              <div className="flex items-center gap-2">
                                <Progress value={metrics.f1} className="h-2" />
                                <span className="text-lg font-bold text-slate-900 min-w-[45px]">
                                  {metrics.f1}%
                                </span>
                              </div>
                            </div>
                          </div>
                          {metrics.tp !== undefined && (
                            <div className="pt-3 border-t border-slate-200 flex gap-4 text-xs text-slate-600">
                              <span className="flex items-center gap-1">
                                <span className="w-2 h-2 rounded-full bg-green-500"></span>
                                TP: {metrics.tp}
                              </span>
                              <span className="flex items-center gap-1">
                                <span className="w-2 h-2 rounded-full bg-red-500"></span>
                                FP: {metrics.fp}
                              </span>
                              <span className="flex items-center gap-1">
                                <span className="w-2 h-2 rounded-full bg-orange-500"></span>
                                FN: {metrics.fn}
                              </span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                    
                    {/* Multilabel-specific metrics */}
                    {performanceMetrics.hamming_loss !== undefined && (
                      <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
                        <div className="bg-white rounded-lg p-3 border border-slate-200">
                          <div className="text-slate-600 mb-1">Hamming Loss</div>
                          <div className="text-xl font-bold text-slate-900">
                            {performanceMetrics.hamming_loss.toFixed(3)}
                          </div>
                          <div className="text-xs text-slate-500 mt-1">
                            Lower is better (fraction of wrong labels)
                          </div>
                        </div>
                        <div className="bg-white rounded-lg p-3 border border-slate-200">
                          <div className="text-slate-600 mb-1">Exact Match Ratio</div>
                          <div className="text-xl font-bold text-slate-900">
                            {performanceMetrics.exact_match_ratio}%
                          </div>
                          <div className="text-xs text-slate-500 mt-1">
                            Posts with all labels correct
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Confusion Matrix (for binary and simple multiclass) */}
                {performanceMetrics.tp !== undefined && !isToleranceBased && !hasPerLabelMetrics && (
                  <div className="bg-slate-50 rounded-xl p-4">
                    <h4 className="font-medium text-slate-700 mb-3">Confusion Matrix</h4>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-green-100 p-3 rounded text-center">
                        <div className="text-lg font-bold text-green-800">TP: {performanceMetrics.tp}</div>
                        <div className="text-xs text-green-600">True Positives</div>
                      </div>
                      <div className="bg-red-100 p-3 rounded text-center">
                        <div className="text-lg font-bold text-red-800">FP: {performanceMetrics.fp}</div>
                        <div className="text-xs text-red-600">False Positives</div>
                      </div>
                      <div className="bg-yellow-100 p-3 rounded text-center">
                        <div className="text-lg font-bold text-yellow-800">FN: {performanceMetrics.fn}</div>
                        <div className="text-xs text-yellow-600">False Negatives</div>
                      </div>
                      <div className="bg-blue-100 p-3 rounded text-center">
                        <div className="text-lg font-bold text-blue-800">TN: {performanceMetrics.tn}</div>
                        <div className="text-xs text-blue-600">True Negatives</div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Error Analysis Button */}
                {performanceMetrics.f1 < 90 && errorAnalysis && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mt-4">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <h4 className="font-semibold text-amber-800 mb-2">F1 Score Below Threshold</h4>
                        <p className="text-sm text-amber-700 mb-3">
                          Your model's F1 score ({performanceMetrics.f1}%) is below the 90% threshold.
                          {taskType === 'multiclass_sentiment' && ' Consider analyzing boundary cases where sentiment is ambiguous.'}
                          {taskType === 'multilabel' && ' Check if specific label combinations are causing issues.'}
                          {taskType === 'binary' && ' Analyze the error patterns to improve performance.'}
                        </p>
                        <Button
                          onClick={handleErrorAnalysisExport}
                          className="bg-amber-600 hover:bg-amber-700 text-white gap-2"
                          size="sm"
                        >
                          <Wand2 className="w-4 h-4" />
                          Open Error Analysis
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="text-xs text-slate-500 mt-2 flex items-center gap-2">
                  <span>Evaluation Method:</span>
                  <Badge variant="outline" className="font-mono text-xs">
                    {performanceMetrics.evaluation_method || 'standard'}
                  </Badge>
                </div>
              </div>
            )}

            {/* Overall Statistics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-blue-50 rounded-xl">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                  <BarChart3 className="w-5 h-5 text-blue-600" />
                </div>
                <div className="text-2xl font-bold text-slate-900">
                  {summaryStats.total_posts || 0}
                </div>
                <div className="text-sm text-slate-600 font-medium">Total Posts</div>
              </div>

              <div className="text-center p-4 bg-green-50 rounded-xl">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                </div>
                <div className="text-2xl font-bold text-slate-900">
                  {summaryStats.posts_with_golden || 0}
                </div>
                <div className="text-sm text-slate-600 font-medium">Golden Annotations</div>
              </div>

              <div className="text-center p-4 bg-purple-50 rounded-xl">
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                  <Users className="w-5 h-5 text-purple-600" />
                </div>
                <div className="text-2xl font-bold text-slate-900">
                  {summaryStats.total_annotations || 0}
                </div>
                <div className="text-sm text-slate-600 font-medium">Total Annotations</div>
              </div>

              <div className="text-center p-4 bg-amber-50 rounded-xl">
                <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                  <Clock className="w-5 h-5 text-amber-600" />
                </div>
                <div className="text-2xl font-bold text-slate-900">
                  {summaryStats.avg_time_per_post ? Math.round(summaryStats.avg_time_per_post) : 0}s
                </div>
                <div className="text-sm text-slate-600 font-medium">Avg Time/Post</div>
              </div>
            </div>

            {/* Train/Test Split Summary */}
            {(summaryStats.train_records || summaryStats.test_records) && (
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 bg-green-50 rounded-xl">
                  <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                    <Users className="w-5 h-5 text-green-600" />
                  </div>
                  <div className="text-2xl font-bold text-slate-900">
                    {summaryStats.train_records || 0}
                  </div>
                  <div className="text-sm text-slate-600 font-medium">Train Records (75%)</div>
                </div>

                <div className="text-center p-4 bg-purple-50 rounded-xl">
                  <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                    <CheckCircle className="w-5 h-5 text-purple-600" />
                  </div>
                  <div className="text-2xl font-bold text-slate-900">
                    {summaryStats.test_records || 0}
                  </div>
                  <div className="text-sm text-slate-600 font-medium">Test Records (25%)</div>
                </div>
              </div>
            )}

            {/* Relevance Breakdown - Only show for binary tasks */}
            {taskType === 'binary' && (
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-4 bg-slate-50 rounded-xl">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span className="text-sm font-medium text-slate-600">Relevant</span>
                  </div>
                  <div className="text-xl font-bold text-slate-900">
                    {summaryStats.amount_of_relevant_posts || 0}
                  </div>
                </div>

                <div className="text-center p-4 bg-slate-50 rounded-xl">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <XCircle className="w-4 h-4 text-red-500" />
                    <span className="text-sm font-medium text-slate-600">Not Relevant</span>
                  </div>
                  <div className="text-xl font-bold text-slate-900">
                    {summaryStats.amount_of_not_relevant_posts || 0}
                  </div>
                </div>

                <div className="text-center p-4 bg-slate-50 rounded-xl">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                    <span className="text-sm font-medium text-slate-600">Skipped</span>
                  </div>
                  <div className="text-xl font-bold text-slate-900">
                    {summaryStats.amount_of_skipped_posts || 0}
                  </div>
                </div>
              </div>
            )}

            {/* Annotator Performance */}
            {annotatorEntries.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-slate-900 mb-4 flex items-center gap-2">
                  <Users className="w-5 h-5 text-slate-500" />
                  Annotator Performance
                </h3>
                <div className="grid gap-3">
                  {annotatorEntries.map(([email, avgTime]) => (
                    <div key={email} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-slate-200 rounded-full flex items-center justify-center">
                          <span className="text-xs font-bold text-slate-600">
                            {email.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <span className="text-sm font-medium text-slate-700">{email}</span>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {Math.round(avgTime)}s avg
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}