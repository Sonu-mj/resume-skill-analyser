/**
 * @file src/components/dashboard/PipelineStatusBanner.tsx
 * Visual pipeline progression indicator showing real-time analysis steps.
 * Handles loading, active steps, completion, and safe error states with correlation IDs.
 */

import React from 'react';

export type PipelineStep = 'idle' | 'parsing' | 'extracting' | 'scoring' | 'matching' | 'recommending' | 'complete' | 'error';

interface PipelineStatusBannerProps {
  currentStep: PipelineStep;
  errorMessage?: string | null;
  correlationId?: string | null;
  onRetry?: () => void;
  onDismissError?: () => void;
}

export const PipelineStatusBanner: React.FC<PipelineStatusBannerProps> = ({
  currentStep,
  errorMessage,
  correlationId,
  onRetry,
  onDismissError,
}) => {
  if (currentStep === 'idle') return null;

  if (currentStep === 'error' && errorMessage) {
    return (
      <div
        role="alert"
        aria-live="assertive"
        className="mb-8 p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
      >
        <div className="flex items-start gap-3">
          <svg
            className="w-5 h-5 text-rose-600 shrink-0 mt-0.5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
          <div>
            <span className="font-semibold text-sm block">Analysis Request Encountered an Issue</span>
            <p className="text-xs text-rose-800 mt-0.5">{errorMessage}</p>
            {correlationId && (
              <span className="inline-block mt-1 font-mono text-[11px] text-rose-600 bg-rose-100/60 px-2 py-0.5 rounded">
                Correlation ID: {correlationId}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
          {onRetry && (
            <button
              onClick={onRetry}
              className="px-3 py-1.5 text-xs font-medium text-white bg-rose-700 hover:bg-rose-800 rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:outline-none"
            >
              Retry Analysis
            </button>
          )}
          {onDismissError && (
            <button
              onClick={onDismissError}
              className="px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:outline-none"
              aria-label="Dismiss error"
            >
              Dismiss
            </button>
          )}
        </div>
      </div>
    );
  }

  const steps = [
    { id: 'parsing', label: '1. Ingest Document' },
    { id: 'extracting', label: '2. Extract Skills' },
    { id: 'scoring', label: '3. Calculate Rating' },
    { id: 'matching', label: '4. Match Jobs' },
    { id: 'recommending', label: '5. Personalized Tips' },
  ];

  const getStepStatus = (stepId: string): 'pending' | 'active' | 'completed' => {
    const stepOrder = ['parsing', 'extracting', 'scoring', 'matching', 'recommending', 'complete'];
    const currentIndex = stepOrder.indexOf(currentStep);
    const stepIndex = stepOrder.indexOf(stepId);

    if (currentIndex > stepIndex || currentStep === 'complete') return 'completed';
    if (currentIndex === stepIndex) return 'active';
    return 'pending';
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="mb-8 p-4 bg-white border border-slate-200 rounded-xl shadow-xs"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100 mb-3">
        <div className="flex items-center gap-2">
          {currentStep !== 'complete' && (
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-600"></span>
            </span>
          )}
          <span className="text-xs font-semibold text-slate-800">
            {currentStep === 'complete' ? 'Analysis Complete' : 'Executing Career Intelligence Pipeline'}
          </span>
        </div>
        <span className="text-xs text-slate-500">
          {currentStep === 'parsing' && 'Validating and parsing document text...'}
          {currentStep === 'extracting' && 'Gemini structured profile & skill extraction...'}
          {currentStep === 'scoring' && 'Evaluating 10-point transparent rubric...'}
          {currentStep === 'matching' && 'Matching against 52 technical roles...'}
          {currentStep === 'recommending' && 'Generating prioritized improvement tips...'}
          {currentStep === 'complete' && 'All modules synchronized and evaluated.'}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {steps.map((s) => {
          const status = getStepStatus(s.id);
          return (
            <div
              key={s.id}
              className={`p-2 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
                status === 'completed'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-100'
                  : status === 'active'
                  ? 'bg-blue-50 text-blue-900 border border-blue-200 font-semibold shadow-xs'
                  : 'bg-slate-50 text-slate-400 border border-slate-100'
              }`}
            >
              {status === 'completed' ? (
                <svg
                  className="w-3.5 h-3.5 text-emerald-600 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
              ) : status === 'active' ? (
                <svg
                  className="w-3.5 h-3.5 text-blue-600 animate-spin shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
              ) : (
                <span className="w-3.5 h-3.5 rounded-full border border-slate-300 inline-block shrink-0" />
              )}
              <span className="truncate">{s.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
