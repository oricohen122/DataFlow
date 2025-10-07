
import React, { useState, useEffect } from 'react';
import { LabelingConfig } from '@/api/entities';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Search, Plus, FileCode, Calendar, Edit, Trash2, Eye, Copy, Tag, ChevronLeft, ChevronRight } from 'lucide-react';
import { format } from 'date-fns';
import { extractFieldsFromXml } from '../components/processor/XmlFieldExtractor';
import EmptyState from '../components/shared/EmptyState';
import ErrorState from '../components/shared/ErrorState';
import InfoTooltip from '../components/shared/InfoTooltip';

export default function ConfigLibrary() {
  const [configs, setConfigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const configsPerPage = 12;

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedConfig, setSelectedConfig] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    xml_content: '',
    tags: ''
  });

  useEffect(() => {
    loadConfigs();
  }, []);

  const loadConfigs = async () => {
    setLoading(true);
    setError(null);
    try {
      const configList = await LabelingConfig.list('-created_date', 100);
      setConfigs(configList);
    } catch (err) {
      console.error('Failed to load configs:', err);
      setError(err.message || 'Failed to load configurations');
    }
    setLoading(false);
  };

  const handleCreate = async () => {
    try {
      const extractedFields = extractFieldsFromXml(formData.xml_content);
      const tagsArray = formData.tags.split(',').map(t => t.trim()).filter(t => t);

      await LabelingConfig.create({
        name: formData.name,
        description: formData.description,
        xml_content: formData.xml_content,
        extracted_fields: extractedFields,
        tags: tagsArray,
        is_active: true
      });

      setCreateDialogOpen(false);
      setFormData({ name: '', description: '', xml_content: '', tags: '' });
      loadConfigs();
    } catch (err) {
      console.error('Failed to create config:', err);
      alert(`Failed to create configuration: ${err.message}`);
    }
  };

  const handleUpdate = async () => {
    if (!selectedConfig) return;

    try {
      const extractedFields = extractFieldsFromXml(formData.xml_content);
      const tagsArray = formData.tags.split(',').map(t => t.trim()).filter(t => t);

      await LabelingConfig.update(selectedConfig.id, {
        name: formData.name,
        description: formData.description,
        xml_content: formData.xml_content,
        extracted_fields: extractedFields,
        tags: tagsArray
      });

      setEditDialogOpen(false);
      setSelectedConfig(null);
      setFormData({ name: '', description: '', xml_content: '', tags: '' });
      loadConfigs();
    } catch (err) {
      console.error('Failed to update config:', err);
      alert(`Failed to update configuration: ${err.message}`);
    }
  };

  const handleDelete = async (configId) => {
    if (window.confirm('Are you sure you want to delete this configuration? This cannot be undone.')) {
      try {
        await LabelingConfig.delete(configId);
        setConfigs(prev => prev.filter(c => c.id !== configId));
      } catch (err) {
        console.error('Failed to delete config:', err);
        alert(`Failed to delete configuration: ${err.message}`);
      }
    }
  };

  const handleDuplicate = async (config) => {
    try {
      await LabelingConfig.create({
        name: `${config.name} (Copy)`,
        description: config.description,
        xml_content: config.xml_content,
        extracted_fields: config.extracted_fields,
        tags: config.tags,
        parent_config_id: config.id,
        is_active: true
      });
      loadConfigs();
    } catch (err) {
      console.error('Failed to duplicate config:', err);
      alert(`Failed to duplicate configuration: ${err.message}`);
    }
  };

  const openEditDialog = (config) => {
    setSelectedConfig(config);
    setFormData({
      name: config.name,
      description: config.description || '',
      xml_content: config.xml_content,
      tags: config.tags?.join(', ') || ''
    });
    setEditDialogOpen(true);
  };

  const openViewDialog = (config) => {
    setSelectedConfig(config);
    setViewDialogOpen(true);
  };

  const filteredConfigs = configs.filter(config => {
    if (!searchTerm) return true;
    return config.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
           (config.description && config.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
           (config.tags && config.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase())));
  });

  const totalPages = Math.ceil(filteredConfigs.length / configsPerPage);
  const paginatedConfigs = filteredConfigs.slice(
    (currentPage - 1) * configsPerPage,
    currentPage * configsPerPage
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-12 bg-white rounded-xl w-1/3"></div>
            {Array(5).fill(0).map((_, i) => (
              <div key={i} className="bg-white rounded-xl h-32"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-6xl mx-auto">
          <ErrorState
            title="Failed to Load Configurations"
            message={error}
            onRetry={loadConfigs}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-6">
      <div className="max-w-6xl mx-auto space-y-6 md:space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pt-4 md:pt-8">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900">Configuration Library</h1>
            <p className="text-slate-600 mt-2 text-sm md:text-base">
              Manage reusable XML labeling configurations
            </p>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <Badge variant="outline" className="text-sm">
              {filteredConfigs.length} of {configs.length} configs
            </Badge>
            <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}> {/* Changed onValueChange to onOpenChange */}
              <DialogTrigger asChild>
                <Button className="gap-2 w-full md:w-auto">
                  <Plus className="w-4 h-4" />
                  <span className="md:inline">New Config</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create New Configuration</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div>
                    <div className="flex items-center gap-1 mb-1">
                      <Label>Name *</Label>
                      <InfoTooltip content="A descriptive name for this configuration" />
                    </div>
                    <Input
                      placeholder="e.g., Sentiment Analysis Config"
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-1 mb-1">
                      <Label>Description</Label>
                      <InfoTooltip content="Optional description of what this config is used for" />
                    </div>
                    <Textarea
                      placeholder="Describe the purpose and use case..."
                      value={formData.description}
                      onChange={(e) => setFormData({...formData, description: e.target.value})}
                      className="h-20 resize-none"
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-1 mb-1">
                      <Label>XML Content *</Label>
                      <InfoTooltip content="Paste your complete XML labeling interface configuration" />
                    </div>
                    <Textarea
                      placeholder="<View>...</View>"
                      value={formData.xml_content}
                      onChange={(e) => setFormData({...formData, xml_content: e.target.value})}
                      className="h-48 font-mono text-xs resize-none"
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-1 mb-1">
                      <Label>Tags</Label>
                      <InfoTooltip content="Comma-separated tags for organizing configs (e.g., sentiment, classification)" />
                    </div>
                    <Input
                      placeholder="sentiment, production, v2"
                      value={formData.tags}
                      onChange={(e) => setFormData({...formData, tags: e.target.value})}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleCreate} disabled={!formData.name || !formData.xml_content}>
                    Create Configuration
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Search */}
        <Card className="bg-white shadow-sm">
          <CardContent className="p-4 md:p-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
              <Input
                placeholder="Search by name, description, or tags..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Configs Grid */}
        {configs.length === 0 ? (
          <Card className="border-dashed border-2 border-slate-300 bg-white">
            <CardContent className="p-0">
              <EmptyState
                icon={FileCode}
                title="No Configurations Yet"
                description="Create your first XML configuration to reuse it across multiple data processing jobs."
                actionLabel="Create First Config"
                onAction={() => setCreateDialogOpen(true)}
              />
            </CardContent>
          </Card>
        ) : paginatedConfigs.length === 0 ? (
          <Card className="border-dashed border-2 border-slate-300 bg-white">
            <CardContent className="p-0">
              <EmptyState
                icon={Search}
                title="No Configurations Match Your Search"
                description="Try adjusting your search term to find what you're looking for."
                actionLabel="Clear Search"
                onAction={() => setSearchTerm('')}
              />
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:gap-6">
            {paginatedConfigs.map((config) => (
              <Card key={config.id} className="overflow-hidden bg-white shadow-md hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5">
                <CardHeader className="pb-3">
                  <div className="flex flex-col md:flex-row items-start justify-between gap-3">
                    <div className="flex items-start gap-3 w-full md:w-auto">
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <FileCode className="w-5 h-5 text-blue-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <CardTitle className="text-lg font-semibold text-slate-900 break-words">
                          {config.name}
                        </CardTitle>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          <Calendar className="w-3 h-3 text-slate-400 flex-shrink-0" />
                          <span className="text-sm text-slate-500">
                            {format(new Date(config.created_date), 'MMM d, yyyy')}
                          </span>
                          {config.version > 1 && (
                            <Badge variant="outline" className="text-xs">
                              v{config.version}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openViewDialog(config)}
                        className="text-slate-400 hover:text-blue-600"
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEditDialog(config)}
                        className="text-slate-400 hover:text-blue-600"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDuplicate(config)}
                        className="text-slate-400 hover:text-green-600"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(config.id)}
                        className="text-slate-400 hover:text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent className="pt-0 space-y-3">
                  {config.description && (
                    <p className="text-sm text-slate-600 line-clamp-2">
                      {config.description}
                    </p>
                  )}

                  {config.extracted_fields && config.extracted_fields.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-slate-700 mb-2">
                        Detected Fields ({config.extracted_fields.length})
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {config.extracted_fields.slice(0, 5).map((field, idx) => (
                          <Badge key={idx} variant="secondary" className="text-xs">
                            {field}
                          </Badge>
                        ))}
                        {config.extracted_fields.length > 5 && (
                          <Badge variant="secondary" className="text-xs">
                            +{config.extracted_fields.length - 5} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}

                  {config.tags && config.tags.length > 0 && (
                    <div className="flex items-center gap-2 flex-wrap">
                      <Tag className="w-3 h-3 text-slate-400" />
                      {config.tags.map((tag, idx) => (
                        <Badge key={idx} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-slate-600">
              Showing {((currentPage - 1) * configsPerPage) + 1} to {Math.min(currentPage * configsPerPage, filteredConfigs.length)} of {filteredConfigs.length} results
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
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(page => {
                    const distance = Math.abs(page - currentPage);
                    return distance <= 1 || page === 1 || page === totalPages;
                  })
                  .map((page, index, array) => {
                    const prevPage = array[index - 1];
                    const showEllipsis = prevPage && page - prevPage > 1;
                    
                    return (
                      <React.Fragment key={page}>
                        {showEllipsis && <span className="px-2 text-slate-400">...</span>}
                        <Button
                          variant={currentPage === page ? "default" : "ghost"}
                          size="sm"
                          onClick={() => setCurrentPage(page)}
                          className="w-8 h-8 p-0"
                        >
                          {page}
                        </Button>
                      </React.Fragment>
                    );
                  })
                }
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

        {/* View Dialog */}
        <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{selectedConfig?.name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              {selectedConfig?.description && (
                <div>
                  <Label className="text-sm font-medium text-slate-700">Description</Label>
                  <p className="text-sm text-slate-600 mt-1">{selectedConfig.description}</p>
                </div>
              )}
              <div>
                <Label className="text-sm font-medium text-slate-700 mb-2 block">XML Content</Label>
                <div className="bg-slate-900 text-slate-100 p-4 rounded-lg font-mono text-xs overflow-x-auto max-h-96">
                  <pre>{selectedConfig?.xml_content}</pre>
                </div>
              </div>
              {selectedConfig?.extracted_fields && selectedConfig.extracted_fields.length > 0 && (
                <div>
                  <Label className="text-sm font-medium text-slate-700 mb-2 block">
                    Detected Fields ({selectedConfig.extracted_fields.length})
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    {selectedConfig.extracted_fields.map((field, idx) => (
                      <Badge key={idx} variant="secondary">
                        {field}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setViewDialogOpen(false)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Configuration</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <Label>Name *</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                />
              </div>
              <div>
                <Label>Description</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="h-20 resize-none"
                />
              </div>
              <div>
                <Label>XML Content *</Label>
                <Textarea
                  value={formData.xml_content}
                  onChange={(e) => setFormData({...formData, xml_content: e.target.value})}
                  className="h-48 font-mono text-xs resize-none"
                />
              </div>
              <div>
                <Label>Tags</Label>
                <Input
                  value={formData.tags}
                  onChange={(e) => setFormData({...formData, tags: e.target.value})}
                  placeholder="comma, separated, tags"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleUpdate} disabled={!formData.name || !formData.xml_content}>
                Save Changes
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
