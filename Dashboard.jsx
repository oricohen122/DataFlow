
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProcessingJob } from '@/api/entities';
import { AnalysisReport } from '@/api/entities';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { 
  TrendingUp, TrendingDown, AlertCircle, CheckCircle, Clock, 
  Database, BarChart2, Plus, Activity, Loader2,
  Filter, Calendar as CalendarIcon, Target
} from 'lucide-react';
import { format, subDays, parseISO, isAfter, isBefore, startOfDay, endOfDay } from 'date-fns';
import { createPageUrl } from '@/utils';
import { getUserPreferences } from '@/components/shared/userPreferences';

const DATE_PRESETS = [
  { label: 'Last Day', value: 1 },
  { label: 'Last 7 Days', value: 7 },
  { label: 'Last 30 Days', value: 30 },
  { label: 'Last 90 Days', value: 90 },
  { label: 'All Time', value: 'all' }
];

export default function Dashboard() {
  const navigate = useNavigate();
  const prefs = getUserPreferences();
  
  const [jobs, setJobs] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedClient, setSelectedClient] = useState('all');
  const [selectedProject, setSelectedProject] = useState('all');
  const [dateFilterMode, setDateFilterMode] = useState('preset'); // 'preset', 'custom-days', 'date-range'
  const [datePreset, setDatePreset] = useState(30);
  const [customDays, setCustomDays] = useState(30);
  const [dateRangeStart, setDateRangeStart] = useState('');
  const [dateRangeEnd, setDateRangeEnd] = useState('');
  const [comparisonView, setComparisonView] = useState('clients');
  
  const [kpis, setKpis] = useState({
    avgF1: 0,
    avgF1Change: 0,
    jobsProcessed: 0,
    jobsChange: 0,
    flaggedJobs: 0,
    flaggedChange: 0
  });

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const getFilteredJobs = () => {
      let filtered = jobs;
      
      if (selectedClient !== 'all') {
        filtered = filtered.filter(job => 
          job.filename?.toLowerCase().includes(selectedClient.toLowerCase())
        );
      }
      
      if (selectedProject !== 'all') {
        filtered = filtered.filter(job => 
          job.filename?.toLowerCase().includes(selectedProject.toLowerCase())
        );
      }
      
      // Date filtering based on mode
      if (dateFilterMode === 'preset' && datePreset !== 'all') {
        const cutoffDate = subDays(new Date(), datePreset);
        filtered = filtered.filter(job => 
          isAfter(parseISO(job.created_date), cutoffDate)
        );
      } else if (dateFilterMode === 'custom-days') {
        const cutoffDate = subDays(new Date(), customDays);
        filtered = filtered.filter(job => 
          isAfter(parseISO(job.created_date), cutoffDate)
        );
      } else if (dateFilterMode === 'date-range' && dateRangeStart && dateRangeEnd) {
        const startDate = new Date(dateRangeStart);
        const endDate = endOfDay(new Date(dateRangeEnd));
        filtered = filtered.filter(job => {
          const jobDate = parseISO(job.created_date);
          return isAfter(jobDate, startDate) && isBefore(jobDate, endDate);
        });
      }
      
      return filtered;
    };

    const calculateMetrics = () => {
      const filtered = getFilteredJobs();
      
      if (filtered.length === 0) {
        setKpis({
          avgF1: 0,
          avgF1Change: 0,
          jobsProcessed: 0,
          jobsChange: 0,
          flaggedJobs: 0,
          flaggedChange: 0
        });
        return;
      }

      const jobsWithMetrics = filtered.filter(job => 
        job.validation_results?.performance_metrics?.f1 !== undefined
      );
      
      const avgF1 = jobsWithMetrics.length > 0
        ? jobsWithMetrics.reduce((sum, job) => 
            sum + (job.validation_results?.performance_metrics?.f1 || 0), 0
          ) / jobsWithMetrics.length
        : 0;

      const flaggedJobs = jobsWithMetrics.filter(job => 
        (job.validation_results?.performance_metrics?.f1 || 0) < prefs.f1Threshold
      ).length;

      // Calculate previous period for comparison
      let prevPeriodJobs = [];
      if (dateFilterMode === 'preset' && datePreset !== 'all') {
        const currentCutoffDate = subDays(new Date(), datePreset);
        const prevPeriodStart = subDays(currentCutoffDate, datePreset);
        const prevPeriodEnd = currentCutoffDate;
        prevPeriodJobs = jobs.filter(job => {
          const jobDate = parseISO(job.created_date);
          return isAfter(jobDate, prevPeriodStart) && isBefore(jobDate, prevPeriodEnd);
        });
      } else if (dateFilterMode === 'custom-days') {
        const currentCutoffDate = subDays(new Date(), customDays);
        const prevPeriodStart = subDays(currentCutoffDate, customDays);
        const prevPeriodEnd = currentCutoffDate;
        prevPeriodJobs = jobs.filter(job => {
          const jobDate = parseISO(job.created_date);
          return isAfter(jobDate, prevPeriodStart) && isBefore(jobDate, prevPeriodEnd);
        });
      } else if (dateFilterMode === 'date-range' && dateRangeStart && dateRangeEnd) {
        const currentStartDate = new Date(dateRangeStart);
        const currentEndDate = new Date(dateRangeEnd);
        const durationMs = currentEndDate.getTime() - currentStartDate.getTime();
        
        const prevPeriodStart = new Date(currentStartDate.getTime() - durationMs);
        const prevPeriodEnd = currentStartDate;
        
        prevPeriodJobs = jobs.filter(job => {
          const jobDate = parseISO(job.created_date);
          return isAfter(jobDate, prevPeriodStart) && isBefore(jobDate, prevPeriodEnd);
        });
      }

      const prevJobsWithMetrics = prevPeriodJobs.filter(job => 
        job.validation_results?.performance_metrics?.f1 !== undefined
      );

      const prevAvgF1 = prevJobsWithMetrics.length > 0
        ? prevJobsWithMetrics.reduce((sum, job) => 
            sum + (job.validation_results?.performance_metrics?.f1 || 0), 0
          ) / prevJobsWithMetrics.length
        : avgF1; // If no previous data, assume no change

      const prevFlagged = prevJobsWithMetrics.length > 0
        ? prevJobsWithMetrics.filter(job => 
            (job.validation_results?.performance_metrics?.f1 || 0) < prefs.f1Threshold
          ).length
        : flaggedJobs; // If no previous data, assume no change

      setKpis({
        avgF1: Math.round(avgF1 * 10) / 10,
        avgF1Change: prevAvgF1 > 0 ? ((avgF1 - prevAvgF1) / prevAvgF1) * 100 : 0,
        jobsProcessed: filtered.length,
        jobsChange: prevPeriodJobs.length > 0 
          ? ((filtered.length - prevPeriodJobs.length) / prevPeriodJobs.length) * 100 
          : 0,
        flaggedJobs,
        flaggedChange: prevFlagged > 0 
          ? ((flaggedJobs - prevFlagged) / prevFlagged) * 100 
          : 0
      });
    };

    calculateMetrics();
  }, [jobs, reports, selectedClient, selectedProject, dateFilterMode, datePreset, customDays, dateRangeStart, dateRangeEnd, prefs.f1Threshold]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [allJobs, allReports] = await Promise.all([
        ProcessingJob.list('-created_date', 200),
        AnalysisReport.list('-created_date', 100)
      ]);
      setJobs(allJobs.filter(job => job.status?.includes('completed')));
      setReports(allReports);
    } catch (error) {
      console.error('Failed to load data:', error);
    }
    setLoading(false);
  };

  const getFilteredJobs = () => {
    let filtered = jobs;
    
    if (selectedClient !== 'all') {
      filtered = filtered.filter(job => 
        job.filename?.toLowerCase().includes(selectedClient.toLowerCase())
      );
    }
    
    if (selectedProject !== 'all') {
      filtered = filtered.filter(job => 
        job.filename?.toLowerCase().includes(selectedProject.toLowerCase())
      );
    }
    
    // Date filtering
    if (dateFilterMode === 'preset' && datePreset !== 'all') {
      const cutoffDate = subDays(new Date(), datePreset);
      filtered = filtered.filter(job => 
        isAfter(parseISO(job.created_date), cutoffDate)
      );
    } else if (dateFilterMode === 'custom-days') {
      const cutoffDate = subDays(new Date(), customDays);
      filtered = filtered.filter(job => 
        isAfter(parseISO(job.created_date), cutoffDate)
      );
    } else if (dateFilterMode === 'date-range' && dateRangeStart && dateRangeEnd) {
      const startDate = new Date(dateRangeStart);
      const endDate = endOfDay(new Date(dateRangeEnd));
      filtered = filtered.filter(job => {
        const jobDate = parseISO(job.created_date);
        return isAfter(jobDate, startDate) && isBefore(jobDate, endDate);
      });
    }
    
    return filtered;
  };

  const getPerformanceChartData = () => {
    const filtered = getFilteredJobs();
    
    const dataByDate = filtered
      .filter(job => job.validation_results?.performance_metrics?.f1 !== undefined)
      .map(job => ({
        date: format(parseISO(job.created_date), 'MMM d, HH:mm'),
        f1: job.validation_results.performance_metrics.f1,
        precision: job.validation_results.performance_metrics.precision || 0,
        recall: job.validation_results.performance_metrics.recall || 0,
        name: job.filename,
        jobId: job.id
      }))
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .slice(-20);

    return dataByDate;
  };

  const getComparisonData = () => {
    const filtered = getFilteredJobs();
    const jobsWithMetrics = filtered.filter(job => 
      job.validation_results?.performance_metrics?.f1 !== undefined
    );

    if (comparisonView === 'clients') {
      const clientData = {};
      
      jobsWithMetrics.forEach(job => {
        const clientName = job.filename?.split('_')[0] || 'Unknown';
        if (!clientData[clientName]) {
          clientData[clientName] = { totalF1: 0, count: 0, jobs: [] };
        }
        clientData[clientName].totalF1 += job.validation_results.performance_metrics.f1;
        clientData[clientName].count += 1;
        clientData[clientName].jobs.push(job);
      });

      return Object.entries(clientData)
        .map(([name, data]) => ({
          name,
          avgF1: Math.round(data.totalF1 / data.count),
          jobCount: data.count,
          flagged: data.jobs.filter(j => j.validation_results.performance_metrics.f1 < prefs.f1Threshold).length
        }))
        .sort((a, b) => b.avgF1 - a.avgF1)
        .slice(0, 10);
    } else {
      const projectData = {};
      
      jobsWithMetrics.forEach(job => {
        const projectName = job.filename?.replace(/\.[^/.]+$/, '').replace(/_\d{4}-\d{2}-\d{2}.*$/, '') || 'Unknown';
        if (!projectData[projectName]) {
          projectData[projectName] = { totalF1: 0, count: 0, jobs: [] };
        }
        projectData[projectName].totalF1 += job.validation_results.performance_metrics.f1;
        projectData[projectName].count += 1;
        projectData[projectName].jobs.push(job);
      });

      return Object.entries(projectData)
        .map(([name, data]) => ({
          name,
          avgF1: Math.round(data.totalF1 / data.count),
          jobCount: data.count,
          flagged: data.jobs.filter(j => j.validation_results.performance_metrics.f1 < prefs.f1Threshold).length
        }))
        .sort((a, b) => b.avgF1 - a.avgF1)
        .slice(0, 10);
    }
  };

  const getUniqueClients = () => {
    const clients = new Set();
    jobs.forEach(job => {
      const parts = job.filename?.split('_') || [];
      if (parts.length > 0) {
        clients.add(parts[0]);
      }
    });
    return Array.from(clients).sort();
  };

  const getUniqueProjects = () => {
    const projects = new Set();
    jobs.forEach(job => {
      const cleaned = job.filename?.replace(/\.[^/.]+$/, '').replace(/_\d{4}-\d{2}-\d{2}.*$/, '');
      if (cleaned) {
        projects.add(cleaned);
      }
    });
    return Array.from(projects).sort();
  };

  const KPICard = ({ title, value, change, icon: Icon, trend, color }) => {
    const isPositive = trend === 'up' ? change >= 0 : change <= 0;
    const TrendIcon = change >= 0 ? TrendingUp : TrendingDown;
    
    return (
      <Card className="hover:shadow-lg transition-all duration-200">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium text-slate-600">{title}</CardTitle>
          <div className={`w-10 h-10 ${color} rounded-xl flex items-center justify-center`}>
            <Icon className="w-5 h-5 text-white" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-slate-900">{value}</div>
          {change !== 0 && (
            <div className="flex items-center gap-1 mt-1">
              <TrendIcon className={`w-4 h-4 ${isPositive ? 'text-green-600' : 'text-red-600'}`} />
              <span className={`text-sm font-medium ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
                {Math.abs(change).toFixed(1)}%
              </span>
              <span className="text-xs text-slate-500">vs prev period</span>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-slate-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const chartData = getPerformanceChartData();
  const comparisonData = getComparisonData();
  const clients = getUniqueClients();
  const projects = getUniqueProjects();

  return (
    <div className="min-h-screen bg-background p-4 md:p-6">
      <div className="max-w-[1600px] mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pt-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">System Health Dashboard</h1>
            <p className="text-slate-600 mt-1">Monitor performance metrics and track annotation quality</p>
          </div>
          <Button 
            onClick={() => navigate(createPageUrl('DataProcessor'))}
            className="bg-blue-600 hover:bg-blue-700 gap-2"
            size="lg"
          >
            <Plus className="w-5 h-5" />
            New Processing
          </Button>
        </div>

        {/* Enhanced Filters */}
        <Card className="bg-white shadow-sm">
          <CardContent className="p-4">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <Filter className="w-4 h-4" />
                Filters
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Client Filter */}
                <div>
                  <Label className="text-xs text-slate-600 mb-1">Client</Label>
                  <Select value={selectedClient} onValueChange={setSelectedClient}>
                    <SelectTrigger>
                      <SelectValue placeholder="All Clients" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Clients</SelectItem>
                      {clients.map(client => (
                        <SelectItem key={client} value={client}>{client}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                {/* Project Filter */}
                <div>
                  <Label className="text-xs text-slate-600 mb-1">Project</Label>
                  <Select value={selectedProject} onValueChange={setSelectedProject}>
                    <SelectTrigger>
                      <SelectValue placeholder="All Projects" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Projects</SelectItem>
                      {projects.map(project => (
                        <SelectItem key={project} value={project}>{project}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                {/* Date Filter Mode */}
                <div>
                  <Label className="text-xs text-slate-600 mb-1">Date Filter Type</Label>
                  <Select value={dateFilterMode} onValueChange={setDateFilterMode}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="preset">Quick Presets</SelectItem>
                      <SelectItem value="custom-days">Custom Days</SelectItem>
                      <SelectItem value="date-range">Date & Time Range</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                {/* Dynamic Date Filter */}
                <div>
                  <Label className="text-xs text-slate-600 mb-1">
                    {dateFilterMode === 'preset' && 'Time Period'}
                    {dateFilterMode === 'custom-days' && 'Number of Days'}
                    {dateFilterMode === 'date-range' && 'Date Range'}
                  </Label>
                  
                  {dateFilterMode === 'preset' && (
                    <Select value={String(datePreset)} onValueChange={(val) => setDatePreset(val === 'all' ? 'all' : Number(val))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {DATE_PRESETS.map(preset => (
                          <SelectItem key={preset.label} value={String(preset.value)}>
                            {preset.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  
                  {dateFilterMode === 'custom-days' && (
                    <Input
                      type="number"
                      min="1"
                      value={customDays}
                      onChange={(e) => setCustomDays(Number(e.target.value))}
                      placeholder="e.g., 45"
                    />
                  )}
                  
                  {dateFilterMode === 'date-range' && (
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-start text-left font-normal">
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {dateRangeStart && dateRangeEnd 
                            ? `${format(new Date(dateRangeStart), 'MMM d, HH:mm')} - ${format(new Date(dateRangeEnd), 'MMM d, HH:mm')}`
                            : 'Select range'
                          }
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-4" align="start">
                        <div className="space-y-3">
                          <div>
                            <Label className="text-xs">Start Date & Time</Label>
                            <Input
                              type="datetime-local"
                              value={dateRangeStart}
                              onChange={(e) => setDateRangeStart(e.target.value)}
                            />
                          </div>
                          <div>
                            <Label className="text-xs">End Date & Time</Label>
                            <Input
                              type="datetime-local"
                              value={dateRangeEnd}
                              onChange={(e) => setDateRangeEnd(e.target.value)}
                            />
                          </div>
                        </div>
                      </PopoverContent>
                    </Popover>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* KPI Cards */}
        <div className="grid md:grid-cols-3 gap-4">
          <KPICard
            title="Average F1 Score"
            value={`${kpis.avgF1}%`}
            change={kpis.avgF1Change}
            icon={TrendingUp}
            trend="up"
            color="bg-gradient-to-br from-blue-600 to-blue-700"
          />
          <KPICard
            title="Jobs Processed"
            value={kpis.jobsProcessed}
            change={kpis.jobsChange}
            icon={Database}
            trend="up"
            color="bg-gradient-to-br from-green-600 to-green-700"
          />
          <KPICard
            title={`Flagged Jobs (<${prefs.f1Threshold}% F1)`}
            value={kpis.flaggedJobs}
            change={kpis.flaggedChange}
            icon={AlertCircle}
            trend="down"
            color="bg-gradient-to-br from-orange-600 to-orange-700"
          />
        </div>

        {/* Performance Trend Chart */}
        <Card className="bg-white shadow-md">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-blue-600" />
                  Performance Over Time
                </CardTitle>
                <p className="text-sm text-slate-600 mt-1">F1 Score trends with precision and recall</p>
              </div>
              <Badge variant="outline" className="text-sm">
                {chartData.length} jobs shown
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis 
                    dataKey="date" 
                    stroke="#64748b"
                    style={{ fontSize: '12px' }}
                  />
                  <YAxis 
                    stroke="#64748b"
                    style={{ fontSize: '12px' }}
                    domain={[0, 100]}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'white', 
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                    }}
                    formatter={(value, name) => {
                      if (name === 'f1' || name === 'precision' || name === 'recall') {
                        return [`${value}%`, name.toUpperCase()];
                      }
                      return [value, name];
                    }}
                  />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="f1" 
                    stroke="#3b82f6" 
                    strokeWidth={3}
                    dot={{ fill: '#3b82f6', r: 4 }}
                    activeDot={{ 
                      r: 6,
                      onClick: (e, payload) => {
                        if (payload?.payload?.jobId) {
                          navigate(createPageUrl('DataAnalysis') + '?jobId=' + payload.payload.jobId);
                        }
                      },
                      style: { cursor: 'pointer' }
                    }}
                    name="F1 Score"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="precision" 
                    stroke="#10b981" 
                    strokeWidth={2}
                    dot={{ fill: '#10b981', r: 3 }}
                    name="Precision"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="recall" 
                    stroke="#f59e0b" 
                    strokeWidth={2}
                    dot={{ fill: '#f59e0b', r: 3 }}
                    name="Recall"
                  />
                  <Line 
                    type="monotone" 
                    dataKey={() => prefs.f1Threshold} 
                    stroke="#ef4444" 
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={false}
                    name="Threshold"
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center py-12">
                <BarChart2 className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">No performance data available for selected filters</p>
                <p className="text-sm text-slate-500 mt-1">Process files with metrics to see trends</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Comparison View */}
        <Card className="bg-white shadow-md">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-purple-600" />
                  Performance Comparison
                </CardTitle>
                <p className="text-sm text-slate-600 mt-1">Compare average F1 scores across datasets</p>
              </div>
              <Tabs value={comparisonView} onValueChange={setComparisonView}>
                <TabsList>
                  <TabsTrigger value="clients">By Client</TabsTrigger>
                  <TabsTrigger value="projects">By Project</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </CardHeader>
          <CardContent>
            {comparisonData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={comparisonData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" domain={[0, 100]} />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    width={150}
                    style={{ fontSize: '12px' }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'white', 
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px'
                    }}
                    formatter={(value, name, props) => {
                      if (name === 'avgF1') {
                        return [
                          <div key="tooltip">
                            <div>Avg F1: {value}%</div>
                            <div className="text-xs text-slate-500">
                              {props.payload.jobCount} jobs | {props.payload.flagged} flagged
                            </div>
                          </div>,
                          ''
                        ];
                      }
                      return [value, name];
                    }}
                  />
                  <Bar 
                    dataKey="avgF1" 
                    fill="#8b5cf6"
                    radius={[0, 8, 8, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center py-12">
                <Target className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-600">No comparison data available</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
