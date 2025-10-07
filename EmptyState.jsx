import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileQuestion, Upload, Settings, HelpCircle, ArrowRight } from "lucide-react";

export default function EmptyState({ 
  icon: Icon = FileQuestion,
  title = "No Data Available",
  description = "Get started by uploading your files or adjusting your filters.",
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  suggestions = []
}) {
  return (
    <Card className="border-2 border-dashed border-slate-300 bg-slate-50">
      <CardContent className="flex flex-col items-center justify-center py-16 px-6">
        <div className="w-20 h-20 bg-slate-200 rounded-full flex items-center justify-center mb-6">
          <Icon className="w-10 h-10 text-slate-400" />
        </div>
        
        <h3 className="text-xl font-bold text-slate-900 mb-2 text-center">
          {title}
        </h3>
        
        <p className="text-slate-600 text-center max-w-md mb-6">
          {description}
        </p>

        {suggestions.length > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6 max-w-xl w-full">
            <div className="flex items-start gap-2 mb-3">
              <HelpCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <h4 className="font-semibold text-blue-900">Quick Tips:</h4>
            </div>
            <ul className="space-y-2 text-sm text-blue-800">
              {suggestions.map((suggestion, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <ArrowRight className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{suggestion}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap gap-3 justify-center">
          {actionLabel && onAction && (
            <Button onClick={onAction} className="gap-2">
              <Upload className="w-4 h-4" />
              {actionLabel}
            </Button>
          )}
          
          {secondaryActionLabel && onSecondaryAction && (
            <Button variant="outline" onClick={onSecondaryAction} className="gap-2">
              <Settings className="w-4 h-4" />
              {secondaryActionLabel}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}