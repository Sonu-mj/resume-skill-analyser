/**
 * @file src/components/dashboard/ImprovementTipsPlaceholder.tsx
 * Clearly labelled Phase 6 placeholder for Evidence-Based Resume Improvement Tips.
 */

import React from 'react';

export const ImprovementTipsPlaceholder: React.FC = () => {
  return (
    <section aria-labelledby="improvement-tips-heading" className="bg-white border border-slate-200 rounded-xl p-6">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full uppercase tracking-wider">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            Phase 6 Milestone · Operational
          </span>
          <h2 id="improvement-tips-heading" className="text-lg font-bold text-slate-900 mt-1">
            Evidence-Based Improvement Recommendations
          </h2>
        </div>
        <span className="text-xs text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md font-medium border border-emerald-100">
          3–5 Prioritized Tips Active
        </span>
      </div>

      <div className="mt-6 border border-dashed border-slate-200 rounded-lg p-6 bg-slate-50/30 text-center">
        <div className="text-sm font-medium text-slate-700">Awaiting Profile Analysis</div>
        <p className="mt-1 text-xs text-slate-500 max-w-lg mx-auto">
          In Phase 6, personalized recommendations will cite specific sections of the submitted resume, suggesting bullet point rewrites with measurable impact metrics and targeted industry keywords.
        </p>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
          <div className="p-3 bg-white border border-slate-200 rounded-lg">
            <span className="text-xs font-semibold text-slate-800 block">High Priority</span>
            <span className="text-[11px] text-slate-500 mt-1 block">
              Missing essential credentials or unquantified leadership achievements.
            </span>
          </div>
          <div className="p-3 bg-white border border-slate-200 rounded-lg">
            <span className="text-xs font-semibold text-slate-800 block">Medium Priority</span>
            <span className="text-[11px] text-slate-500 mt-1 block">
              Weak action verbs or formatting inconsistencies across work history.
            </span>
          </div>
          <div className="p-3 bg-white border border-slate-200 rounded-lg">
            <span className="text-xs font-semibold text-slate-800 block">Low Priority</span>
            <span className="text-[11px] text-slate-500 mt-1 block">
              Secondary keyword optimization and optional phrasing polish.
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
