import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function LoadingOverlay({ message, progress, visible }) {
  if (!visible) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center">
      <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full mx-4">
        <div className="flex flex-col items-center">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-6">
            <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
          </div>
          
          <h3 className="text-xl font-bold text-slate-900 mb-2">Processing Your Data</h3>
          <p className="text-slate-600 text-center mb-6">{message}</p>
          
          {progress !== undefined && (
            <div className="w-full">
              <div className="flex justify-between text-sm text-slate-600 mb-2">
                <span>Progress</span>
                <span className="font-semibold">{progress}%</span>
              </div>
              <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-blue-500 to-blue-600 transition-all duration-500 ease-out rounded-full"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
          
          <p className="text-xs text-slate-400 mt-4">Please don't close this window</p>
        </div>
      </div>
    </div>
  );
}