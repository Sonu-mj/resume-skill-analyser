/**
 * @file src/components/dashboard/JobMatchingPlaceholder.tsx
 * Clearly labelled Phase 5 placeholder for Job Description Matching.
 */

import React from 'react';

export const JobMatchingPlaceholder: React.FC = () => {
  return (
    <section aria-labelledby="job-matching-heading" className="bg-white border border-slate-200 rounded-xl p-6">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div>
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Phase 5 Milestone · Scheduled
          </span>
          <h2 id="job-matching-heading" className="text-lg font-bold text-slate-900">
            Job Opportunity Matching Engine
          </h2>
        </div>
        <span className="text-xs text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
          Semantic & Keyword Fit
        </span>
      </div>

      <div className="mt-6 border border-dashed border-slate-200 rounded-lg p-6 bg-slate-50/30 text-center">
        <div className="text-sm font-medium text-slate-700">No Job Listings Evaluated Yet</div>
        <p className="mt-1 text-xs text-slate-500 max-w-lg mx-auto">
          Phase 5 will pair parsed candidate competencies with target position requirements, highlighting required vs. preferred skill overlap and concrete qualification gaps.
        </p>

        <div className="mt-6 text-left max-w-md mx-auto bg-white border border-slate-200 rounded-lg p-4 text-xs">
          <span className="font-semibold text-slate-800 block mb-2">Planned Match Engine Factors:</span>
          <ul className="space-y-1.5 text-slate-600 list-disc list-inside">
            <li>Strict required skills coverage (0% - 100%)</li>
            <li>Preferred skill bonus weighting</li>
            <li>Seniority and tenure alignment (Entry, Mid, Senior, Lead)</li>
            <li>Role-specific qualification gap summary</li>
          </ul>
        </div>
      </div>
    </section>
  );
};
