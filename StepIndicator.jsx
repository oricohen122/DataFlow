import React from 'react';
import { CheckCircle, Circle } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function StepIndicator({ steps, currentStep }) {
  return (
    <div className="w-full py-6">
      <div className="flex items-center justify-between">
        {steps.map((step, index) => {
          const stepNumber = index + 1;
          const isCompleted = stepNumber < currentStep;
          const isCurrent = stepNumber === currentStep;
          
          return (
            <React.Fragment key={step.id}>
              <div className="flex flex-col items-center relative">
                <div className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300",
                  isCompleted && "bg-green-500 border-green-500",
                  isCurrent && "bg-blue-500 border-blue-500",
                  !isCompleted && !isCurrent && "bg-white border-slate-300"
                )}>
                  {isCompleted ? (
                    <CheckCircle className="w-5 h-5 text-white" />
                  ) : (
                    <span className={cn(
                      "text-sm font-semibold",
                      isCurrent ? "text-white" : "text-slate-400"
                    )}>
                      {stepNumber}
                    </span>
                  )}
                </div>
                <div className="mt-2 text-center">
                  <p className={cn(
                    "text-xs font-medium",
                    isCurrent && "text-blue-600",
                    isCompleted && "text-green-600",
                    !isCompleted && !isCurrent && "text-slate-400"
                  )}>
                    {step.label}
                  </p>
                </div>
              </div>
              
              {index < steps.length - 1 && (
                <div className={cn(
                  "flex-1 h-0.5 mx-4 transition-all duration-300",
                  isCompleted ? "bg-green-500" : "bg-slate-200"
                )} />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}