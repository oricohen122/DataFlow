import React, { useState, useEffect, useCallback } from 'react';
import { agentSDK } from '@/agents';
import ConversationList from '../components/assistant/ConversationList';
import ChatWindow from '../components/assistant/ChatWindow';
import { Loader2, MessageSquare } from 'lucide-react';
import EmptyState from '../components/shared/EmptyState';

const AGENT_NAME = 'dataflow_assistant';

export default function AssistantPage() {
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [activeConversation, setActiveConversation] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadConversations = useCallback(async () => {
    setLoading(prev => prev || true);
    try {
      const convs = await agentSDK.listConversations({ agent_name: AGENT_NAME });
      setConversations(convs);
      if (convs.length > 0 && !activeConversationId) {
        setActiveConversationId(convs[0].id);
      } else if (convs.length === 0) {
        setActiveConversationId(null);
      }
    } catch (error) {
      console.error("Failed to load conversations:", error);
    }
    setLoading(false);
  }, [activeConversationId]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!activeConversationId) {
      setActiveConversation(null);
      return;
    }

    const unsubscribe = agentSDK.subscribeToConversation(activeConversationId, (data) => {
      setActiveConversation(data);
    });

    return () => {
      unsubscribe();
    };
  }, [activeConversationId]);

  const handleCreateConversation = async (initialMessage = null) => {
    try {
      const newConv = await agentSDK.createConversation({
        agent_name: AGENT_NAME,
        metadata: {
          name: initialMessage && typeof initialMessage === 'string' ? initialMessage.substring(0, 50) : "New Conversation"
        }
      });
      
      if (initialMessage && typeof initialMessage === 'string') {
        await agentSDK.addMessage(newConv, {
          role: 'user',
          content: initialMessage,
        });
      }

      await loadConversations();
      setActiveConversationId(newConv.id);
      
      return newConv;
    } catch (error) {
      console.error("Failed to create conversation:", error);
      return null;
    }
  };
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-slate-600">Loading assistant...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar - Hidden on mobile, shown on larger screens */}
      <div className="hidden md:block w-80 border-r border-slate-200 bg-white">
        <ConversationList
          conversations={conversations}
          activeConversationId={activeConversationId}
          onSelect={setActiveConversationId}
          onCreate={handleCreateConversation}
        />
      </div>
      
      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col relative">
        {/* Mobile: Show conversation list button when no active conversation */}
        {!activeConversation && conversations.length > 0 && (
          <div className="md:hidden absolute top-4 left-4 z-10">
            <button 
              onClick={() => {/* Toggle mobile sidebar */}}
              className="p-3 bg-white rounded-xl shadow-lg border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              <MessageSquare className="w-5 h-5 text-slate-600" />
            </button>
          </div>
        )}
        
        {(!activeConversation && conversations.length > 0) && (
          <div className="absolute top-4 right-4 z-10">
            <a 
              href={agentSDK.getWhatsAppConnectURL('dataflow_assistant')} 
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg shadow-md hover:shadow-lg transition-all duration-200 text-sm font-medium"
            >
              💬 WhatsApp
            </a>
          </div>
        )}
        
        <ChatWindow 
          conversation={activeConversation}
          onCreateConversation={handleCreateConversation}
        />
      </div>
    </div>
  );
}