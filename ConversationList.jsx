import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Plus, MessageSquare, Search, Calendar, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

export default function ConversationList({ conversations, activeConversationId, onSelect, onCreate }) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredConversations = conversations.filter(conv => 
    conv.metadata?.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDelete = async (e, conversationId) => {
    e.stopPropagation();
    
    // Note: Conversation deletion is not yet supported by the agent SDK
    // For now, we'll just show a message
    alert('Conversation deletion will be available in a future update. For now, you can create new conversations and ignore old ones.');
    
    // TODO: Implement when agentSDK supports deleteConversation
    // if (window.confirm('Delete this conversation? This cannot be undone.')) {
    //   try {
    //     await agentSDK.deleteConversation(conversationId);
    //     window.location.reload();
    //   } catch (error) {
    //     console.error('Failed to delete conversation:', error);
    //     alert('Failed to delete conversation');
    //   }
    // }
  };

  return (
    <div className="h-full flex flex-col bg-white">
      <div className="p-4 border-b border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900">Conversations</h2>
          <Button onClick={() => onCreate()} size="sm" className="gap-2">
            <Plus className="w-4 h-4" />
            New
          </Button>
        </div>
        
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Search conversations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 text-sm"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {filteredConversations.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            <MessageSquare className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm">
              {searchTerm ? 'No matching conversations' : 'No conversations yet'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredConversations.map((conv) => {
              const isActive = conv.id === activeConversationId;
              const lastMessage = conv.messages?.[conv.messages.length - 1];
              
              return (
                <button
                  key={conv.id}
                  onClick={() => onSelect(conv.id)}
                  className={cn(
                    "w-full p-4 text-left hover:bg-slate-50 transition-colors group",
                    isActive && "bg-blue-50 hover:bg-blue-50 border-l-4 border-blue-600"
                  )}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h3 className={cn(
                      "font-medium text-sm line-clamp-1",
                      isActive ? "text-blue-900" : "text-slate-900"
                    )}>
                      {conv.metadata?.name || 'Untitled Conversation'}
                    </h3>
                    {/* Temporarily hide delete button until SDK supports it */}
                    {/* <button
                      onClick={(e) => handleDelete(e, conv.id)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="w-3 h-3 text-red-600" />
                    </button> */}
                  </div>
                  
                  {lastMessage && (
                    <p className="text-xs text-slate-600 line-clamp-2 mb-2">
                      {lastMessage.role === 'user' ? 'You: ' : 'Assistant: '}
                      {lastMessage.content?.substring(0, 60) || '...'}
                    </p>
                  )}
                  
                  <div className="flex items-center gap-1 text-xs text-slate-400">
                    <Calendar className="w-3 h-3" />
                    {format(new Date(conv.created_date), 'MMM d, h:mm a')}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}