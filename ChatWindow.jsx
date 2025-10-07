import React, { useState, useRef, useEffect } from 'react';
import MessageBubble from './MessageBubble';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Send, Sparkles, Bot, Paperclip } from 'lucide-react';
import { agentSDK } from '@/agents';
import { toast } from "sonner";

export default function ChatWindow({ conversation, onCreateConversation }) {
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation?.messages, conversation]);

  useEffect(() => {
    // Focus input when conversation changes
    if (conversation) {
      inputRef.current?.focus();
    }
  }, [conversation?.id]);

  const handleSend = async () => {
    if (!input.trim() || isSending) {
      return;
    }

    const messageContent = input;
    setInput('');
    setIsSending(true);
    
    try {
      if (!conversation) {
        await onCreateConversation(messageContent);
      } else {
        await agentSDK.addMessage(conversation, {
          role: 'user',
          content: messageContent,
        });
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      toast.error('Failed to send message. Please try again.');
      setInput(messageContent); // Restore the message
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const isAgentTyping = conversation?.messages?.length > 0 && 
    conversation.messages[conversation.messages.length - 1].role === 'assistant' && 
    !conversation.messages[conversation.messages.length - 1].content;

  const suggestedQuestions = [
    "What was the F1 score for the last completed job?",
    "Show me jobs with errors",
    "Summarize the latest analysis report",
    "What configs are tagged with 'sentiment'?"
  ];

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-slate-50 to-white">
      <div className="flex-1 overflow-y-auto p-4 md:p-6">
        {(!conversation || !conversation.messages || conversation.messages.length === 0) ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-2xl flex items-center justify-center mb-6 shadow-lg">
              <Bot className="w-10 h-10 text-blue-600" />
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-slate-800 mb-2">DataFlow Assistant</h2>
            <p className="text-slate-600 mt-2 max-w-md mb-8 text-sm md:text-base">
              Your AI sidekick for querying jobs, analyzing reports, and managing configurations.
            </p>
            
            {/* Suggested Questions */}
            <div className="w-full max-w-2xl mb-8">
              <p className="text-sm font-medium text-slate-700 mb-3">Try asking:</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {suggestedQuestions.map((question, idx) => (
                  <button
                    key={idx}
                    onClick={() => setInput(question)}
                    className="text-left p-4 bg-white border border-slate-200 rounded-xl hover:border-blue-300 hover:bg-blue-50 transition-all duration-200 group"
                  >
                    <p className="text-sm text-slate-700 group-hover:text-blue-700">
                      {question}
                    </p>
                  </button>
                ))}
              </div>
            </div>
            
            {/* WhatsApp Integration Card */}
            <div className="mt-4 p-6 bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200 rounded-2xl max-w-md w-full shadow-md">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                  💬
                </div>
                <div>
                  <h3 className="font-bold text-green-800">Use on WhatsApp</h3>
                  <p className="text-xs text-green-600">Get instant updates anywhere</p>
                </div>
              </div>
              <p className="text-sm text-green-700 mb-4">
                Connect your assistant to WhatsApp for real-time notifications and quick queries on the go.
              </p>
              <a
                href={agentSDK.getWhatsAppConnectURL('dataflow_assistant')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium transition-colors duration-200 w-full justify-center shadow-md hover:shadow-lg"
              >
                💬 Connect WhatsApp
              </a>
            </div>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto space-y-4">
            {conversation.messages.map((msg, index) => (
              <MessageBubble key={index} message={msg} />
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="border-t border-slate-200 bg-white p-4 md:p-6">
        <div className="max-w-4xl mx-auto">
          {isAgentTyping && (
            <div className="flex items-center gap-2 text-sm text-slate-500 mb-3 animate-pulse">
              <Sparkles className="w-4 h-4 text-blue-500" />
              <span>Assistant is thinking...</span>
            </div>
          )}
          
          <div className="relative flex items-center gap-2">
            <div className="flex-1 relative">
              <Input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask the assistant anything..."
                disabled={isSending}
                className="pr-12 h-12 text-base shadow-sm"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                onClick={() => toast.info('File upload coming soon!')}
              >
                <Paperclip className="w-5 h-5" />
              </button>
            </div>
            <Button
              onClick={handleSend}
              disabled={!input.trim() || isSending}
              size="lg"
              className="h-12 px-6 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md hover:shadow-lg transition-all"
            >
              {isSending ? (
                <Sparkles className="w-5 h-5 animate-pulse" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </Button>
          </div>
          
          <p className="text-xs text-center text-slate-500 mt-3">
            Press Enter to send • Shift + Enter for new line
          </p>
        </div>
      </div>
    </div>
  );
}