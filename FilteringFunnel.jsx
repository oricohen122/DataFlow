import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChevronDown, AlertTriangle, CheckCircle, XCircle } from "lucide-react";

export default function FilteringFunnel({ funnelData }) {
  if (!funnelData || !funnelData.steps) return null;

  const totalPosts = funnelData.total_posts || 0;
  const finalCount = funnelData.final_valid_posts || 0;

  const getPercentage = (count) => {
    if (totalPosts === 0) return 0;
    return Math.round((count / totalPosts) * 100);
  };

  const getStepColor = (step) => {
    if (step.filtered_count === 0) return 'bg-green-50 border-green-200';
    if (step.filtered_count < step.posts_at_start * 0.1) return 'bg-yellow-50 border-yellow-200';
    return 'bg-red-50 border-red-200';
  };

  const getStepIcon = (step) => {
    if (step.filtered_count === 0) return <CheckCircle className="w-5 h-5 text-green-600" />;
    if (step.filtered_count < step.posts_at_start * 0.1) return <AlertTriangle className="w-5 h-5 text-yellow-600" />;
    return <XCircle className="w-5 h-5 text-red-600" />;
  };

  return (
    <Card className="shadow-md border-0 bg-white hover:shadow-lg transition-all duration-200">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
              <ChevronDown className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <CardTitle className="text-xl font-bold text-slate-900">Filtering Funnel</CardTitle>
              <p className="text-slate-600 mt-1">See where posts were filtered out</p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-slate-900">{finalCount}</div>
            <div className="text-sm text-slate-600">Final Valid Posts</div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Summary Bar */}
        <div className="flex items-center gap-2 p-4 bg-slate-50 rounded-xl">
          <div className="flex-1">
            <div className="text-sm text-slate-600 mb-2">Processing Pipeline</div>
            <div className="w-full bg-slate-200 rounded-full h-3 overflow-hidden">
              <div 
                className="bg-green-600 h-full transition-all duration-500"
                style={{ width: `${getPercentage(finalCount)}%` }}
              />
            </div>
          </div>
          <div className="text-right">
            <Badge variant="outline" className="text-base">
              {getPercentage(finalCount)}% passed
            </Badge>
          </div>
        </div>

        {/* Funnel Steps */}
        <div className="space-y-3">
          {funnelData.steps.map((step, index) => (
            <div key={index}>
              <div className={`border-2 rounded-xl p-4 ${getStepColor(step)}`}>
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-3">
                    {getStepIcon(step)}
                    <div>
                      <h4 className="font-semibold text-slate-900">{step.step_name}</h4>
                      <p className="text-xs text-slate-600 mt-1">{step.description}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-slate-900">{step.posts_remaining}</div>
                    <div className="text-xs text-slate-600">remaining</div>
                  </div>
                </div>

                {step.filtered_count > 0 && (
                  <div className="mt-3 p-3 bg-white rounded-lg border">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-700">
                        <strong>{step.filtered_count}</strong> posts filtered out
                      </span>
                      <Badge variant="destructive">
                        -{getPercentage(step.filtered_count)}%
                      </Badge>
                    </div>
                    {step.reason && (
                      <div className="mt-2 text-xs text-slate-600 italic">
                        Reason: {step.reason}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {index < funnelData.steps.length - 1 && (
                <div className="flex justify-center py-1">
                  <ChevronDown className="w-5 h-5 text-slate-400" />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Final Summary */}
        <div className={`p-4 rounded-xl border-2 ${
          finalCount === 0 ? 'bg-red-50 border-red-300' :
          finalCount < totalPosts * 0.5 ? 'bg-yellow-50 border-yellow-300' :
          'bg-green-50 border-green-300'
        }`}>
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-semibold text-slate-900">Final Result</h4>
              <p className="text-sm text-slate-600 mt-1">
                {finalCount === 0 ? 
                  'No posts passed all filters' :
                  `${finalCount} out of ${totalPosts} posts ready for export`
                }
              </p>
            </div>
            <div className="text-3xl font-bold text-slate-900">
              {finalCount}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}