
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnalysisReport } from '@/api/entities';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  FileText, Eye, Calendar, Search, ChevronLeft, ChevronRight,
  TrendingUp, AlertCircle, CheckCircle, Lightbulb, Trash2, CheckSquare
} from 'lucide-react';
import { format } from 'date-fns';
import { createPageUrl } from '@/utils';
import EmptyState from '../components/shared/EmptyState';
import ErrorState from '../components/shared/ErrorState';
import { toast } from 'sonner';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label'; // Import Label for accessibility

export default function AnalysisHistory() {
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const reportsPerPage = 9;

  // New state for bulk selection
  const [selectedReports, setSelectedReports] = useState([]);
  const [isSelecting, setIsSelecting] = useState(false);

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    setLoading(true);
    setError(null);
    try {
      const reportList = await AnalysisReport.list('-created_date', 100);
      setReports(reportList);
    } catch (err) {
      console.error('Failed to load reports:', err);
      setError(err.message || 'Failed to load analysis reports');
    }
    setLoading(false);
  };

  const handleDelete = async (reportId) => {
    if (!window.confirm('Are you sure you want to delete this analysis report? This action cannot be undone.')) {
      return;
    }

    try {
      await AnalysisReport.delete(reportId);
      setReports(prev => prev.filter(report => report.id !== reportId));
      toast.success('Report deleted successfully');
      // Pagination adjustment will be handled by the useEffect watching filteredReports.length
    } catch (err) {
      console.error('Failed to delete report:', err);
      toast.error(`Failed to delete report: ${err.message}`);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedReports.length === 0) return;

    if (!window.confirm(`Are you sure you want to delete ${selectedReports.length} report(s)? This action cannot be undone.`)) {
      return;
    }

    try {
      await Promise.all(selectedReports.map(reportId => AnalysisReport.delete(reportId)));
      setReports(prev => prev.filter(report => !selectedReports.includes(report.id)));
      setSelectedReports([]); // Clear selections after bulk delete
      setIsSelecting(false); // Exit selection mode
      toast.success(`${selectedReports.length} report(s) deleted successfully`);
      // Pagination adjustment will be handled by the useEffect watching filteredReports.length
    } catch (err) {
      console.error('Failed to delete reports:', err);
      toast.error(`Failed to delete some reports: ${err.message}`);
    }
  };

  const handleSelectAll = () => {
    const allPaginatedReportIds = paginatedReports.map(report => report.id);
    const allSelectedOnPage = allPaginatedReportIds.every(id => selectedReports.includes(id));

    if (allSelectedOnPage) {
      // Deselect all reports on the current page
      setSelectedReports(prev => prev.filter(id => !allPaginatedReportIds.includes(id)));
    } else {
      // Select all reports on the current page, merging with any already selected from other pages
      setSelectedReports(prev => [...new Set([...prev, ...allPaginatedReportIds])]);
    }
  };

  const handleToggleSelect = (reportId) => {
    setSelectedReports(prev =>
      prev.includes(reportId)
        ? prev.filter(id => id !== reportId)
        : [...prev, reportId]
    );
  };

  const filteredReports = reports.filter(report =>
    report.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    report.summary?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil(filteredReports.length / reportsPerPage);
  const paginatedReports = filteredReports.slice(
    (currentPage - 1) * reportsPerPage,
    currentPage * reportsPerPage
  );

  // Reset current page when search term changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  // Adjust current page if it becomes invalid after filter/delete operations
  useEffect(() => {
    // If the current page is out of bounds after filtering/deletion
    if (totalPages > 0 && currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
    // If there are no filtered reports left, and we're not on page 1, go to page 1
    else if (filteredReports.length === 0 && currentPage !== 1) {
      setCurrentPage(1);
      setSelectedReports([]); // Clear selections if all filtered reports disappear
    }
  }, [filteredReports.length, totalPages, currentPage]);


  const handleViewReport = (report) => {
    // Store report data and navigate to DataAnalysis page
    sessionStorage.setItem('analysisData', JSON.stringify({
      configName: report.name
    }));
    navigate(createPageUrl('DataAnalysis') + '?reportId=' + report.id);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-12 bg-white rounded-xl w-1/3"></div>
            <div className="grid md:grid-cols-3 gap-6">
              {Array(6).fill(0).map((_, i) => (
                <div key={i} className="bg-white rounded-xl h-64"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-7xl mx-auto">
          <ErrorState
            title="Failed to Load Analysis Reports"
            message={error}
            onRetry={loadReports}
            onHome={() => navigate(createPageUrl('DataAnalysis'))}
          />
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
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900">Analysis Reports</h1>
            <p className="text-slate-600 mt-2 text-sm md:text-base">
              View your AI-powered error analysis reports
            </p>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <Badge variant="outline" className="text-sm">
              {filteredReports.length} of {reports.length} reports
            </Badge>
            {!isSelecting ? (
              <>
                {/* Only show 'Select' button if there are reports to select */}
                {reports.length > 0 && (
                  <Button
                    variant="outline"
                    onClick={() => setIsSelecting(true)}
                    className="gap-2"
                  >
                    <CheckSquare className="w-4 h-4" />
                    Select
                  </Button>
                )}
                <Button onClick={() => navigate(createPageUrl('DataAnalysis'))} className="gap-2">
                  <TrendingUp className="w-4 h-4" />
                  <span className="hidden md:inline">New Analysis</span>
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsSelecting(false);
                    setSelectedReports([]); // Clear selections when canceling
                  }}
                  className="gap-2"
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleBulkDelete}
                  disabled={selectedReports.length === 0}
                  className="gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete ({selectedReports.length})
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Search */}
        <Card className="bg-white shadow-sm">
          <CardContent className="p-4 md:p-6">
            <div className="flex flex-col md:flex-row gap-4 items-center">
              {isSelecting && paginatedReports.length > 0 && (
                <div className="flex items-center space-x-2 flex-shrink-0">
                  <Checkbox
                    id="select-all-on-page"
                    checked={
                      paginatedReports.length > 0 &&
                      paginatedReports.every(report => selectedReports.includes(report.id))
                    }
                    onCheckedChange={handleSelectAll}
                  />
                  <Label htmlFor="select-all-on-page" className="text-sm font-medium cursor-pointer">
                    Select All on Page
                  </Label>
                </div>
              )}
              <div className="flex-1 relative w-full">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                <Input
                  placeholder="Search reports..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                  disabled={isSelecting} // Disable search input when selecting
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Reports Grid */}
        {reports.length === 0 ? (
          <Card className="border-dashed border-2 border-slate-300 bg-white">
            <CardContent className="p-0">
              <EmptyState
                icon={FileText}
                title="No Analysis Reports Yet"
                description="Generate your first AI-powered error analysis to see insights appear here."
                actionLabel="Start Analysis"
                onAction={() => navigate(createPageUrl('DataAnalysis'))}
              />
            </CardContent>
          </Card>
        ) : paginatedReports.length === 0 ? (
          <Card className="border-dashed border-2 border-slate-300 bg-white">
            <CardContent className="p-0">
              <EmptyState
                icon={Search}
                title="No Reports Match Your Search"
                description="Try a different search term to find what you're looking for."
                actionLabel="Clear Search"
                onAction={() => setSearchTerm('')}
              />
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {paginatedReports.map((report) => {
              const isSelected = selectedReports.includes(report.id);

              return (
                <Card
                  key={report.id}
                  className={`overflow-hidden bg-white shadow-md transition-all duration-200 relative
                    ${isSelecting ? 'cursor-pointer hover:shadow-lg' : 'hover:shadow-xl hover:-translate-y-1 group'}
                    ${isSelected ? 'ring-2 ring-blue-500 ring-offset-2' : ''}
                  `}
                  onClick={() => isSelecting ? handleToggleSelect(report.id) : handleViewReport(report)}
                >
                  {isSelecting && (
                    <div className="absolute top-3 left-3 z-10 p-1 bg-white/70 backdrop-blur-sm rounded-md shadow-sm">
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => handleToggleSelect(report.id)}
                        className="data-[state=checked]:bg-blue-500"
                      />
                    </div>
                  )}

                  {!isSelecting && (
                    <div className="absolute top-3 right-3 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(report.id);
                        }}
                        className="w-8 h-8 bg-white/90 backdrop-blur-sm hover:bg-red-50 text-slate-400 hover:text-red-600 shadow-sm rounded-md"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  )}

                  <CardHeader className="pb-3 bg-gradient-to-br from-purple-50 to-indigo-50">
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm">
                        <FileText className="w-6 h-6 text-purple-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-lg font-semibold text-slate-900 break-words line-clamp-2 group-hover:text-purple-600 transition-colors">
                          {report.name}
                        </CardTitle>
                        <div className="flex items-center gap-1 text-xs text-slate-500 mt-1">
                          <Calendar className="w-3 h-3" />
                          {format(new Date(report.created_date), 'MMM d, yyyy')}
                        </div>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="pt-4 space-y-4">
                    {/* Summary Preview */}
                    <div>
                      <p className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-1">
                        <Lightbulb className="w-4 h-4 text-amber-500" />
                        Key Findings
                      </p>
                      <p className="text-xs text-slate-600 line-clamp-3">
                        {report.summary?.split('\n').filter(s => s.trim())[0]?.replace(/^-/, '').trim() || 'No summary available'}
                      </p>
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-2 gap-2">
                      <div className="text-center p-2 bg-red-50 rounded-lg">
                        <div className="text-lg font-bold text-red-600">
                          {report.error_patterns?.length || 0}
                        </div>
                        <div className="text-xs text-slate-600">Error Patterns</div>
                      </div>
                      <div className="text-center p-2 bg-green-50 rounded-lg">
                        <div className="text-lg font-bold text-green-600">
                          {report.recommendations?.length || 0}
                        </div>
                        <div className="text-xs text-slate-600">Recommendations</div>
                      </div>
                    </div>

                    {/* View Button */}
                    <Button
                      variant="outline"
                      className="w-full gap-2 group-hover:bg-purple-50 group-hover:border-purple-300 group-hover:text-purple-700 transition-all"
                      disabled={isSelecting} // Disable view button when selecting
                    >
                      <Eye className="w-4 h-4" />
                      View Full Report
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-slate-600">
              Showing {((currentPage - 1) * reportsPerPage) + 1} to {Math.min(currentPage * reportsPerPage, filteredReports.length)} of {filteredReports.length} results
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="w-4 h-4" />
                <span className="hidden md:inline ml-1">Previous</span>
              </Button>
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) {
                    pageNum = i + 1;
                  } else if (currentPage <= 3) {
                    pageNum = i + 1;
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = currentPage - 2 + i;
                  }

                  return (
                    <Button
                      key={i}
                      variant={currentPage === pageNum ? "default" : "ghost"}
                      size="sm"
                      onClick={() => setCurrentPage(pageNum)}
                      className="w-8 h-8 p-0"
                    >
                      {pageNum}
                    </Button>
                  );
                })}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
              >
                <span className="hidden md:inline mr-1">Next</span>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
