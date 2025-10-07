import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle, RefreshCw, HelpCircle, ExternalLink, CheckCircle } from "lucide-react";

export default function ErrorState({ 
  error,
  title = "Something Went Wrong",
  onRetry,
  onReset,
  showDetails = false
}) {
  const getErrorMessage = () => {
    if (typeof error === 'string') return error;
    if (error?.message) return error.message;
    if (error?.response?.data?.error) return error.response.data.error;
    return "An unexpected error occurred. Please try again.";
  };

  const getErrorSolution = () => {
    const message = getErrorMessage().toLowerCase();
    
    if (message.includes('folder') || message.includes('drive')) {
      return {
        issue: "Google Drive/Folder Access Issue",
        solutions: [
          "Verify you're using a Folder ID or Shared Drive ID, not a Spreadsheet ID",
          "Shared Drive IDs typically start with '0' (e.g., 0AKKHDOhEjfJtUk9PVA)",
          "Check that the service account has Editor access to the folder",
          "Make sure you've shared the folder with the service account email"
        ],
        helpLink: "https://developers.google.com/drive/api/guides/folder"
      };
    }
    
    if (message.includes('timeout') || message.includes('network')) {
      return {
        issue: "Network or Timeout Error",
        solutions: [
          "Check your internet connection",
          "The file might be too large - try with a smaller dataset first",
          "Wait a moment and try again",
          "If the problem persists, contact support"
        ]
      };
    }
    
    if (message.includes('permission') || message.includes('unauthorized')) {
      return {
        issue: "Permission Error",
        solutions: [
          "Verify that your API keys and credentials are correctly set",
          "Check that you have the necessary permissions for this operation",
          "Try logging out and logging back in",
          "Contact your administrator if you need elevated access"
        ]
      };
    }
    
    if (message.includes('no valid data') || message.includes('filtered out')) {
      return {
        issue: "Data Filtering Issue",
        solutions: [
          "Lower the minimum annotations requirement in your configuration",
          "Try a different golden annotation strategy (e.g., 'First Accepted' instead of 'Majority Vote')",
          "Remove the golden value filter if you have one set",
          "Check that your data file contains annotations that meet your criteria",
          "Review the 'Expert Review' emails if using that strategy"
        ]
      };
    }
    
    return {
      issue: "General Error",
      solutions: [
        "Try refreshing the page",
        "Check that all required fields are filled correctly",
        "Try with a smaller dataset to isolate the issue",
        "Contact support if the problem continues"
      ]
    };
  };

  const errorInfo = getErrorSolution();

  return (
    <Card className="border-2 border-red-200 bg-red-50">
      <CardHeader>
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-5 h-5 text-red-600" />
          </div>
          <div className="flex-1">
            <CardTitle className="text-red-900">{title}</CardTitle>
            <p className="text-red-700 mt-2 text-sm leading-relaxed">
              {getErrorMessage()}
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Solution Section */}
        <div className="bg-white rounded-lg p-4 border-2 border-blue-200">
          <div className="flex items-start gap-2 mb-3">
            <HelpCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <h4 className="font-semibold text-blue-900">{errorInfo.issue}</h4>
          </div>
          
          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-700 mb-2">Try these solutions:</p>
            {errorInfo.solutions.map((solution, idx) => (
              <div key={idx} className="flex items-start gap-2 text-sm text-slate-700">
                <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                <span>{solution}</span>
              </div>
            ))}
          </div>

          {errorInfo.helpLink && (
            <Button
              variant="link"
              className="mt-3 p-0 h-auto text-blue-600"
              asChild
            >
              <a href={errorInfo.helpLink} target="_blank" rel="noopener noreferrer">
                Learn more <ExternalLink className="w-3 h-3 ml-1" />
              </a>
            </Button>
          )}
        </div>

        {/* Error Details (collapsible) */}
        {showDetails && error && (
          <details className="bg-slate-100 rounded-lg p-4">
            <summary className="cursor-pointer font-medium text-slate-700 text-sm">
              Technical Details
            </summary>
            <pre className="mt-3 text-xs text-slate-600 overflow-auto whitespace-pre-wrap">
              {JSON.stringify(error, null, 2)}
            </pre>
          </details>
        )}

        {/* Actions */}
        <div className="flex flex-wrap gap-3">
          {onRetry && (
            <Button onClick={onRetry} className="gap-2">
              <RefreshCw className="w-4 h-4" />
              Try Again
            </Button>
          )}
          
          {onReset && (
            <Button variant="outline" onClick={onReset} className="gap-2">
              Start Over
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}