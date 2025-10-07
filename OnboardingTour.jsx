import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { X, ChevronRight, ArrowRight, CheckCircle, Loader2 } from 'lucide-react';
import { getUserPreferences, saveUserPreferences } from '@/components/shared/userPreferences';

const tourSteps = [
  {
    id: 'welcome',
    title: '👋 Welcome to DataFlow!',
    description: 'Let\'s walk through your first data processing job together. We\'ll guide you through each step, and you can actually complete the workflow as we go.',
    position: 'center',
    action: 'click_next',
    highlightTarget: null
  },
  {
    id: 'upload-data',
    title: '📁 Step 1: Upload Your Data File',
    description: 'Click or drag-and-drop your HumanSignal JSON export file into the box on the left. We\'ll wait for you to upload it.',
    position: 'bottom',
    action: 'wait_for_data_file',
    highlightTarget: '.upload-zone',
    pointer: 'top-left'
  },
  {
    id: 'upload-config',
    title: '⚙️ Step 2: Add Your Configuration',
    description: 'Now upload your XML labeling config, paste it, or select one from your library. The app will automatically detect available fields from both files.',
    position: 'bottom',
    action: 'wait_for_config',
    highlightTarget: '.config-zone',
    pointer: 'top-right'
  },
  {
    id: 'configure',
    title: '🔧 Step 3: Set Your Preferences',
    description: 'Specify which emails to exclude (model predictions) and select columns for your prompt engineering export. You can adjust these now or use the defaults.',
    position: 'top',
    action: 'click_next',
    highlightTarget: '.config-section',
    pointer: 'bottom'
  },
  {
    id: 'process',
    title: '🚀 Step 4: Start Processing',
    description: 'Click the "Process Files" button below. DataFlow will validate, process, split your data into train/test sets, and calculate performance metrics.',
    position: 'top',
    action: 'wait_for_processing',
    highlightTarget: '.process-button',
    pointer: 'bottom'
  },
  {
    id: 'results',
    title: '📊 Step 5: Review & Export',
    description: 'Once processing completes, you\'ll see your F1 score and can choose to either get quick results via Slack or dive deep into error analysis.',
    position: 'center',
    action: 'click_next',
    highlightTarget: null
  },
  {
    id: 'complete',
    title: '✅ You\'re All Set!',
    description: 'You now know the complete workflow! Explore the sidebar to access your history, config library, and AI assistant. You can restart this tour anytime from the help menu.',
    position: 'center',
    action: 'click_finish',
    highlightTarget: null
  }
];

export default function OnboardingTour({ 
  onComplete, 
  dataFile, 
  configFile, 
  xmlContent,
  processing 
}) {
  const [currentStep, setCurrentStep] = useState(0);
  const [visible, setVisible] = useState(false);
  const [highlightPosition, setHighlightPosition] = useState(null);
  const [stepCompleted, setStepCompleted] = useState(false);
  const observerRef = useRef(null);

  useEffect(() => {
    const prefs = getUserPreferences();
    if (!prefs.hasSeenOnboarding) {
      setTimeout(() => setVisible(true), 1000);
    }
  }, []);

  const step = tourSteps[currentStep];

  const handleComplete = useCallback(() => {
    saveUserPreferences({ hasSeenOnboarding: true });
    setVisible(false);
    if (onComplete) onComplete();
  }, [onComplete]);

  const handleNext = useCallback(() => {
    if (currentStep < tourSteps.length - 1) {
      setCurrentStep(prev => prev + 1);
      setStepCompleted(false);
    } else {
      handleComplete();
    }
  }, [currentStep, handleComplete]);

  const handleSkip = useCallback(() => {
    handleComplete();
  }, [handleComplete]);

  // Calculate highlight position for the current target
  useEffect(() => {
    if (!visible || !step.highlightTarget) {
      setHighlightPosition(null);
      return;
    }

    const updatePosition = () => {
      const element = document.querySelector(step.highlightTarget);
      if (element) {
        const rect = element.getBoundingClientRect();
        setHighlightPosition({
          top: rect.top - 8,
          left: rect.left - 8,
          width: rect.width + 16,
          height: rect.height + 16
        });
      }
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition);

    // Observe DOM changes for dynamic content
    if (step.highlightTarget) {
      const targetElement = document.querySelector(step.highlightTarget);
      if (targetElement) {
        observerRef.current = new MutationObserver(updatePosition);
        observerRef.current.observe(targetElement, {
          attributes: true,
          childList: true,
          subtree: true
        });
      }
    }

    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition);
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [visible, step.highlightTarget]);

  // Check if step conditions are met
  useEffect(() => {
    if (!visible) return;

    switch (step.action) {
      case 'wait_for_data_file':
        if (dataFile) {
          setStepCompleted(true);
          setTimeout(() => handleNext(), 1500);
        }
        break;
      case 'wait_for_config':
        if (configFile || (xmlContent && xmlContent.trim().length > 0)) {
          setStepCompleted(true);
          setTimeout(() => handleNext(), 1500);
        }
        break;
      case 'wait_for_processing':
        if (processing) {
          setStepCompleted(true);
          setTimeout(() => handleNext(), 2000);
        }
        break;
      default:
        setStepCompleted(false);
    }
  }, [visible, step.action, dataFile, configFile, xmlContent, processing, handleNext]);

  const getTooltipPosition = () => {
    if (!highlightPosition) return {};
    
    const baseStyle = {
      position: 'fixed',
      zIndex: 103
    };

    switch (step.position) {
      case 'bottom':
        return {
          ...baseStyle,
          top: highlightPosition.top + highlightPosition.height + 20,
          left: highlightPosition.left + highlightPosition.width / 2,
          transform: 'translateX(-50%)'
        };
      case 'top':
        return {
          ...baseStyle,
          bottom: window.innerHeight - highlightPosition.top + 20,
          left: highlightPosition.left + highlightPosition.width / 2,
          transform: 'translateX(-50%)'
        };
      case 'center':
      default:
        return {
          ...baseStyle,
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)'
        };
    }
  };

  if (!visible) return null;

  return (
    <>
      {/* Dark Backdrop with Cut-out Highlight */}
      <div className="fixed inset-0 z-[100] pointer-events-none">
        <svg className="w-full h-full">
          <defs>
            <mask id="spotlight-mask">
              <rect x="0" y="0" width="100%" height="100%" fill="white" />
              {highlightPosition && (
                <rect
                  x={highlightPosition.left}
                  y={highlightPosition.top}
                  width={highlightPosition.width}
                  height={highlightPosition.height}
                  rx="12"
                  fill="black"
                />
              )}
            </mask>
          </defs>
          <rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill="rgba(15, 23, 42, 0.75)"
            mask="url(#spotlight-mask)"
          />
        </svg>
      </div>

      {/* Highlight Border */}
      {highlightPosition && (
        <div
          className="fixed z-[101] pointer-events-none rounded-xl transition-all duration-300"
          style={{
            top: highlightPosition.top,
            left: highlightPosition.left,
            width: highlightPosition.width,
            height: highlightPosition.height,
            border: '3px solid #3B82F6',
            boxShadow: '0 0 0 4px rgba(59, 130, 246, 0.2), 0 0 20px rgba(59, 130, 246, 0.4)'
          }}
        >
          {/* Animated Pulse */}
          <div className="absolute inset-0 rounded-xl border-2 border-blue-400 animate-ping opacity-75" />
        </div>
      )}

      {/* Tour Tooltip */}
      <div style={getTooltipPosition()} className="w-full max-w-md mx-4 z-[102]">
        <div className="bg-white rounded-2xl shadow-2xl p-6 relative">
          <button
            onClick={handleSkip}
            className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Progress Dots */}
          <div className="flex items-center gap-2 mb-4">
            {tourSteps.map((_, index) => (
              <div
                key={index}
                className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                  index === currentStep
                    ? 'bg-blue-600'
                    : index < currentStep
                    ? 'bg-green-500'
                    : 'bg-slate-200'
                }`}
              />
            ))}
          </div>

          <h3 className="text-xl font-bold text-slate-900 mb-2 pr-8">{step.title}</h3>
          <p className="text-slate-600 mb-6">{step.description}</p>

          <div className="flex items-center justify-between gap-3">
            <Button variant="ghost" onClick={handleSkip} className="text-slate-600">
              Skip Tour
            </Button>

            {step.action === 'click_next' || step.action === 'click_finish' ? (
              <Button onClick={handleNext} className="gap-2">
                {step.action === 'click_finish' ? (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    Finish Tour
                  </>
                ) : (
                  <>
                    Next Step
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </Button>
            ) : (
              <div className="flex items-center gap-2 text-sm">
                {stepCompleted ? (
                  <>
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <span className="text-green-600 font-medium">Step Complete!</span>
                  </>
                ) : (
                  <>
                    <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                    <span className="text-slate-600">Waiting for action...</span>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Pointer Arrow */}
          {step.pointer && highlightPosition && (
            <div
              className="absolute w-0 h-0"
              style={{
                ...(step.pointer === 'top-left' && {
                  top: '-12px',
                  left: '40px',
                  borderLeft: '12px solid transparent',
                  borderRight: '12px solid transparent',
                  borderBottom: '12px solid white'
                }),
                ...(step.pointer === 'top-right' && {
                  top: '-12px',
                  right: '40px',
                  borderLeft: '12px solid transparent',
                  borderRight: '12px solid transparent',
                  borderBottom: '12px solid white'
                }),
                ...(step.pointer === 'bottom' && {
                  bottom: '-12px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  borderLeft: '12px solid transparent',
                  borderRight: '12px solid transparent',
                  borderTop: '12px solid white'
                })
              }}
            />
          )}
        </div>
      </div>
    </>
  );
}