/**
 * @file src/components/dashboard/ProfileRatingPlaceholder.tsx
 * Clearly labelled Phase 4 placeholder for Profile Strength Rating.
 * Displays the transparent 10-point scoring rubric breakdown.
 */

import React from 'react';

export const ProfileRatingPlaceholder: React.FC = () => {
  const rubricFactors = [
    {
      name: 'Action Verbs & Measurable Metrics',
      weight: '2.5 / 10',
      description: 'Presence of quantified business impact, percentage improvements, and strong outcome-driven action verbs.',
    },
    {
      name: 'Experience Depth & Career Progression',
      weight: '2.5 / 10',
      description: 'Chronological continuity, role responsibility growth, and demonstration of progressive leadership.',
    },
    {
      name: 'Skill Clarity & Industry Relevance',
      weight: '2.0 / 10',
      description: 'Unambiguous categorization of competencies, modern frameworks, and domain-specific terminology.',
    },
    {
      name: 'Education & Verified Credentials',
      weight: '1.5 / 10',
      description: 'Degree credentials, field of study alignment, accredited certifications, and academic achievements.',
    },
    {
      name: 'Presentation, Typography & Hygiene',
      weight: '1.5 / 10',
      description: 'Structural consistency, clean section hierarchy, absence of typos, and scannable formatting.',
    },
  ];

  return (
    <section aria-labelledby="profile-rating-heading" className="bg-white border border-slate-200 rounded-xl p-6">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div>
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Phase 4 Milestone · Scheduled
          </span>
          <h2 id="profile-rating-heading" className="text-lg font-bold text-slate-900">
            Profile Strength Rating & Transparent Rubric
          </h2>
        </div>
        <span className="text-xs text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
          10.0 Scale Rubric
        </span>
      </div>

      <div className="mt-6">
        <p className="text-xs text-slate-600 mb-4 leading-relaxed">
          Unlike opaque AI scoring black-boxes, this platform calculates candidate strength on a transparent 10-point rubric with explainable criteria. Ratings will activate in Phase 4 once resume ingestion and normalization pipelines are operational.
        </p>

        <div className="space-y-3">
          {rubricFactors.map((factor) => (
            <div key={factor.name} className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-xs font-semibold text-slate-900 block">{factor.name}</span>
                <span className="text-xs text-slate-500 mt-0.5 block">{factor.description}</span>
              </div>
              <span className="text-xs font-mono tabular-nums font-semibold text-slate-700 bg-white border border-slate-200 px-2.5 py-1 rounded shrink-0 self-start sm:self-auto">
                {factor.weight}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
