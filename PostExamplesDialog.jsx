import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Search, ExternalLink, CheckCircle, XCircle, AlertTriangle, Copy, ChevronRight } from "lucide-react";
import { toast } from "sonner";

export default function PostExamplesDialog({ open, onOpenChange, examples, errorType, taskType }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPost, setSelectedPost] = useState(null);

  if (!examples || examples.length === 0) return null;

  const filteredExamples = examples.filter(ex => 
    !searchTerm || 
    ex._id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ex.post_text?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ex.ground_truth?.toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
    ex.model_prediction?.toString().toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCopyPostId = (postId) => {
    navigator.clipboard.writeText(postId);
    toast.success('Post ID copied to clipboard');
  };

  const getErrorIcon = () => {
    if (errorType?.includes('False Positive')) return <XCircle className="w-5 h-5 text-red-500" />;
    if (errorType?.includes('False Negative')) return <AlertTriangle className="w-5 h-5 text-orange-500" />;
    return <AlertTriangle className="w-5 h-5 text-amber-500" />;
  };

  const getErrorColor = () => {
    if (errorType?.includes('False Positive')) return 'bg-red-50 border-red-200 text-red-800';
    if (errorType?.includes('False Negative')) return 'bg-orange-50 border-orange-200 text-orange-800';
    return 'bg-amber-50 border-amber-200 text-amber-800';
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <div className="flex items-center gap-3">
            {getErrorIcon()}
            <div>
              <DialogTitle className="text-xl">Error Examples: {errorType}</DialogTitle>
              <p className="text-sm text-slate-600 mt-1">
                {filteredExamples.length} {filteredExamples.length === 1 ? 'example' : 'examples'} found
              </p>
            </div>
          </div>
        </DialogHeader>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Search by Post ID or content..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <div className="flex-1 overflow-y-auto">
          {selectedPost ? (
            <div className="space-y-4">
              <Button
                variant="ghost"
                onClick={() => setSelectedPost(null)}
                className="mb-2"
              >
                ← Back to List
              </Button>
              
              <Card className={`p-6 border-2 ${getErrorColor()}`}>
                <div className="space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-lg flex items-center gap-2">
                        Post Details
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => handleCopyPostId(selectedPost._id)}
                        >
                          <Copy className="w-3 h-3" />
                        </Button>
                      </h3>
                      <p className="text-sm text-slate-600 font-mono mt-1">{selectedPost._id}</p>
                    </div>
                    {selectedPost.url && (
                      <Button
                        variant="outline"
                        size="sm"
                        asChild
                      >
                        <a href={selectedPost.url} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="w-4 h-4 mr-2" />
                          View Original
                        </a>
                      </Button>
                    )}
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <h4 className="font-semibold text-sm text-slate-700">Ground Truth</h4>
                      <Badge className="bg-green-100 text-green-800 text-base px-3 py-1">
                        <CheckCircle className="w-4 h-4 mr-2" />
                        {selectedPost.ground_truth}
                      </Badge>
                    </div>
                    <div className="space-y-2">
                      <h4 className="font-semibold text-sm text-slate-700">Model Prediction</h4>
                      <Badge className="bg-red-100 text-red-800 text-base px-3 py-1">
                        <XCircle className="w-4 h-4 mr-2" />
                        {selectedPost.model_prediction}
                      </Badge>
                    </div>
                  </div>

                  {selectedPost.post_text && (
                    <div>
                      <h4 className="font-semibold text-sm text-slate-700 mb-2">Post Content</h4>
                      <div className="bg-white rounded-lg p-4 border border-slate-200 max-h-64 overflow-y-auto">
                        <p className="text-sm text-slate-700 whitespace-pre-wrap">{selectedPost.post_text}</p>
                      </div>
                    </div>
                  )}

                  {selectedPost.avg_sentiment && (
                    <div className="grid md:grid-cols-3 gap-4">
                      <div>
                        <h4 className="font-semibold text-sm text-slate-700 mb-1">Avg Sentiment</h4>
                        <Badge variant="outline">{selectedPost.avg_sentiment}</Badge>
                      </div>
                      {selectedPost.acceptable_set && (
                        <div>
                          <h4 className="font-semibold text-sm text-slate-700 mb-1">Acceptable Set</h4>
                          <div className="flex gap-1 flex-wrap">
                            {selectedPost.acceptable_set.map((val, i) => (
                              <Badge key={i} variant="outline">{val}</Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    {selectedPost.platform && (
                      <div>
                        <span className="text-slate-600">Platform:</span>
                        <span className="ml-2 font-medium">{selectedPost.platform}</span>
                      </div>
                    )}
                    {selectedPost.dataset && (
                      <div>
                        <span className="text-slate-600">Dataset:</span>
                        <span className="ml-2 font-medium">{selectedPost.dataset}</span>
                      </div>
                    )}
                    {selectedPost.annotator && (
                      <div>
                        <span className="text-slate-600">Annotator:</span>
                        <span className="ml-2 font-medium text-xs">{selectedPost.annotator}</span>
                      </div>
                    )}
                    {selectedPost.lead_time && (
                      <div>
                        <span className="text-slate-600">Lead Time:</span>
                        <span className="ml-2 font-medium">{selectedPost.lead_time}s</span>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredExamples.length === 0 ? (
                <div className="text-center py-12">
                  <Search className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                  <p className="text-slate-600">No examples match your search</p>
                </div>
              ) : (
                filteredExamples.map((example, idx) => (
                  <Card
                    key={idx}
                    className="p-4 hover:shadow-md transition-shadow cursor-pointer border-2 hover:border-blue-300"
                    onClick={() => setSelectedPost(example)}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="font-mono text-sm text-slate-600 truncate">
                            {example._id}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 flex-shrink-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopyPostId(example._id);
                            }}
                          >
                            <Copy className="w-3 h-3" />
                          </Button>
                        </div>
                        
                        {example.post_text && (
                          <p className="text-sm text-slate-700 line-clamp-2 mb-2">
                            {example.post_text}
                          </p>
                        )}
                        
                        <div className="flex flex-wrap gap-2">
                          <Badge className="bg-green-100 text-green-800 text-xs">
                            GT: {example.ground_truth}
                          </Badge>
                          <Badge className="bg-red-100 text-red-800 text-xs">
                            Model: {example.model_prediction}
                          </Badge>
                          {example.dataset && (
                            <Badge variant="outline" className="text-xs">
                              {example.dataset}
                            </Badge>
                          )}
                        </div>
                      </div>
                      
                      <ChevronRight className="w-5 h-5 text-slate-400 flex-shrink-0 mt-1" />
                    </div>
                  </Card>
                ))
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}