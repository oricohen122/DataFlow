import React, { useState, useEffect } from 'react';
import { LabelingConfig } from '@/api/entities';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Search, FileCode, Calendar, Loader2, Tag } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';

export default function ConfigLibraryDialog({ open, onOpenChange, onSelectConfig }) {
  const [configs, setConfigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (open) {
      loadConfigs();
    }
  }, [open]);

  const loadConfigs = async () => {
    setLoading(true);
    try {
      const configList = await LabelingConfig.filter({ is_active: true }, '-created_date', 50);
      setConfigs(configList);
    } catch (error) {
      console.error('Failed to load configs:', error);
      toast.error('Failed to load configurations from library');
    }
    setLoading(false);
  };

  const filteredConfigs = configs.filter(config =>
    config.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    config.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    config.tags?.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleSelect = (config) => {
    onSelectConfig(config);
    toast.success(`Selected: ${config.name}`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-xl">Configuration Library</DialogTitle>
          <p className="text-sm text-slate-600">Select a configuration to use for processing</p>
        </DialogHeader>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Search configurations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            </div>
          ) : filteredConfigs.length === 0 ? (
            <div className="text-center py-12">
              <FileCode className="w-16 h-16 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-600">
                {searchTerm ? 'No configurations match your search' : 'No configurations available'}
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredConfigs.map((config) => (
                <button
                  key={config.id}
                  onClick={() => handleSelect(config)}
                  className="text-left p-4 border-2 border-slate-200 rounded-xl hover:border-blue-400 hover:bg-blue-50 transition-all group"
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:bg-blue-200 transition-colors">
                        <FileCode className="w-5 h-5 text-blue-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-slate-900 mb-1 break-words group-hover:text-blue-700 transition-colors">
                          {config.name}
                        </h3>
                        {config.description && (
                          <p className="text-sm text-slate-600 line-clamp-2 mb-2">
                            {config.description}
                          </p>
                        )}
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <Calendar className="w-3 h-3" />
                          {format(new Date(config.created_date), 'MMM d, yyyy')}
                        </div>
                      </div>
                    </div>
                  </div>

                  {config.extracted_fields && config.extracted_fields.length > 0 && (
                    <div className="mt-3">
                      <p className="text-xs font-medium text-slate-700 mb-1">
                        Fields ({config.extracted_fields.length})
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {config.extracted_fields.slice(0, 8).map((field, idx) => (
                          <Badge key={idx} variant="secondary" className="text-xs">
                            {field}
                          </Badge>
                        ))}
                        {config.extracted_fields.length > 8 && (
                          <Badge variant="secondary" className="text-xs">
                            +{config.extracted_fields.length - 8} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}

                  {config.tags && config.tags.length > 0 && (
                    <div className="mt-2 flex items-center gap-2 flex-wrap">
                      <Tag className="w-3 h-3 text-slate-400" />
                      {config.tags.map((tag, idx) => (
                        <Badge key={idx} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}