import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, FileSpreadsheet, Info } from 'lucide-react';
import { createGoogleSheet } from '@/api/functions';
import { toast } from 'sonner';
import { getUserPreferences } from '@/components/shared/userPreferences';

export default function ExportDialog({ open, onOpenChange, job, onExportComplete }) {
  const prefs = getUserPreferences();
  
  const [folderId, setFolderId] = useState(prefs.googleFolderId || '');
  const [includeFPInTrain, setIncludeFPInTrain] = useState(true);
  const [includeFNInTrain, setIncludeFNInTrain] = useState(true);
  const [includeTestErrors, setIncludeTestErrors] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (open) {
      setFolderId(prefs.googleFolderId || '');
      setError(null);
    }
  }, [open, prefs.googleFolderId]);

  const handleExport = async () => {
    if (!folderId.trim()) {
      setError('Please enter a Google Drive Folder ID');
      return;
    }

    if (!job?.id) {
      setError('No job data available');
      return;
    }

    setExporting(true);
    setError(null);

    try {
      const result = await createGoogleSheet({
        jobId: job.id,
        folderId: folderId.trim(),
        includeFPInTrain,
        includeFNInTrain,
        includeTestErrors
      });

      if (!result.data.success) {
        throw new Error(result.data.error || 'Failed to create Google Sheet');
      }

      toast.success('Google Sheet created successfully!');
      
      if (onExportComplete) {
        onExportComplete(result.data.spreadsheetId, result.data.spreadsheetUrl);
      }

      onOpenChange(false);
      window.open(result.data.spreadsheetUrl, '_blank');
    } catch (err) {
      console.error('Export failed:', err);
      setError(err.message || 'Failed to create Google Sheet');
      toast.error(`Export failed: ${err.message}`);
    } finally {
      setExporting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5" />
            Export to Google Sheets
          </DialogTitle>
          <DialogDescription>
            Configure export options and specify where to create the sheet
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div>
            <Label htmlFor="folder-id" className="text-sm font-semibold mb-2 block">
              Google Drive Folder ID *
            </Label>
            <Input
              id="folder-id"
              value={folderId}
              onChange={(e) => setFolderId(e.target.value)}
              placeholder="Enter folder or shared drive ID"
              className="font-mono text-sm"
            />
            <p className="text-xs text-slate-500 mt-1">
              Find this in your Google Drive folder URL after /folders/
            </p>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <h4 className="text-sm font-semibold text-blue-900 mb-2 flex items-center gap-2">
              <Info className="w-4 h-4" />
              What to include:
            </h4>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="include-fp"
                  checked={includeFPInTrain}
                  onCheckedChange={setIncludeFPInTrain}
                />
                <Label htmlFor="include-fp" className="text-sm text-slate-700 cursor-pointer">
                  False Positives from Training Set
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="include-fn"
                  checked={includeFNInTrain}
                  onCheckedChange={setIncludeFNInTrain}
                />
                <Label htmlFor="include-fn" className="text-sm text-slate-700 cursor-pointer">
                  False Negatives from Training Set
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="include-test"
                  checked={includeTestErrors}
                  onCheckedChange={setIncludeTestErrors}
                />
                <Label htmlFor="include-test" className="text-sm text-slate-700 cursor-pointer">
                  All Errors from Test Set
                </Label>
              </div>
            </div>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={exporting}>
            Cancel
          </Button>
          <Button onClick={handleExport} disabled={exporting || !folderId.trim()}>
            {exporting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Creating...
              </>
            ) : (
              'Create Sheet'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}