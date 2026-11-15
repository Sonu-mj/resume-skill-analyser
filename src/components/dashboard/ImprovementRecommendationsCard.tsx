/**
 * @file src/components/dashboard/ImprovementRecommendationsCard.tsx
 * Displays 3–5 prioritized, actionable resume improvement recommendations.
 * Highlights absent vs. not demonstrated skills, observed weaknesses, rationales,
 * actionable steps, and role-specific adaptations when a target job is selected.
 */

import React from 'react';
import { ImprovementTip, JobListing } from '../../../shared/types.ts';

interface ImprovementRecommendationsCardProps {
  tips: ImprovementTip[];
  selectedJob?: JobListing | null;
  onClearSelectedJob?: () => void;
  isLoading?: boolean;
}

export const ImprovementRecommendationsCard: React.FC<ImprovementRecommendationsCardProps> = ({
  tips,
  selectedJob,
  onClearSelectedJob,
  isLoading,
}) => {
  if (isLoading) {
    return (
      <section
        aria-labelledby="tips-heading"
        className="bg-white border border-slate-200 rounded-xl p-6"
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Recommendations Engine
            </span>
            <h2 id="tips-heading" className="text-lg font-bold text-slate-900">
              Personalized Improvement Tips
            </h2>
          </div>
          <span className="text-xs text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md font-medium">
            Generating tips...
          </span>
        </div>

        <div className="mt-6 space-y-4 animate-pulse">
          <div className="h-24 bg-slate-100 rounded-lg" />
          <div className="h-24 bg-slate-100 rounded-lg" />
          <div className="h-24 bg-slate-100 rounded-lg" />
        </div>
      </section>
    );
  }

  if (!tips || tips.length === 0) {
    return (
      <section
        aria-labelledby="tips-heading"
        className="bg-white border border-slate-200 rounded-xl p-6"
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Recommendations Engine
            </span>
            <h2 id="tips-heading" className="text-lg font-bold text-slate-900">
              Personalized Improvement Tips
            </h2>
          </div>
          <span className="text-xs text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
            3–5 Actionable Tips
          </span>
        </div>

        <div className="mt-6 border border-dashed border-slate-200 rounded-lg p-6 text-center bg-slate-50/40">
          <div className="text-sm font-semibold text-slate-800">No Tips Generated Yet</div>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
            Upload and analyze a resume to generate evidence-based recommendations prioritizing the highest-impact improvements across skills, projects, and work experience.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="tips-heading"
      className="bg-white border border-slate-200 rounded-xl p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <span className="text-xs font-semibold text-purple-700 uppercase tracking-wider">
            Prioritized Action Items ({tips.length})
          </span>
          <h2 id="tips-heading" className="text-lg font-bold text-slate-900 mt-0.5">
            Personalized Improvement Tips
          </h2>
        </div>

        <span className="text-xs text-purple-800 bg-purple-50 border border-purple-100 px-2.5 py-1 rounded-md font-medium self-start sm:self-auto">
          Evidence-Grounded
        </span>
      </div>

      {/* Target Job Adaptation Banner */}
      {selectedJob ? (
        <div className="mt-4 p-3 bg-blue-50/70 border border-blue-200 rounded-lg flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-blue-900 truncate">
            <span className="font-semibold shrink-0">Tailored for:</span>
            <span className="truncate">
              <strong>{selectedJob.title}</strong> at {selectedJob.company}
            </span>
          </div>
          {onClearSelectedJob && (
            <button
              onClick={onClearSelectedJob}
              className="text-xs text-blue-700 hover:text-blue-900 underline font-medium shrink-0"
            >
              Clear Role Filter
            </button>
          )}
        </div>
      ) : (
        <p className="text-xs text-slate-500 mt-3 leading-relaxed">
          Tips are prioritized to maximize resume clarity and technical credibility. Select a job in the opportunity panel to tailor recommendations to a specific target position.
        </p>
      )}

      {/* Tips List (3–5 items) */}
      <div className="mt-4 space-y-3.5">
        {tips.map((tip) => {
          const priorityStyles = {
            high: 'bg-rose-50 text-rose-700 border-rose-200',
            medium: 'bg-amber-50 text-amber-700 border-amber-200',
            low: 'bg-slate-100 text-slate-700 border-slate-200',
          };

          return (
            <div
              key={tip.id}
              className="p-4 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-all shadow-2xs"
            >
              {/* Header row: Priority, Category, and Gap Distinction */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded border ${
                      priorityStyles[tip.priority] || priorityStyles.medium
                    }`}
                  >
                    {tip.priority} Priority
                  </span>

                  <span className="text-xs text-slate-500 capitalize font-medium">
                    {tip.category.replace('_', ' ')}
                  </span>
                </div>

                {/* Clear distinction between Absent vs Not Demonstrated */}
                {tip.skillGapType === 'absent' && (
                  <span
                    className="text-[10px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded"
                    title="This required skill is missing entirely from your profile"
                  >
                    Absent from Profile
                  </span>
                )}
                {tip.skillGapType === 'not_demonstrated' && (
                  <span
                    className="text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded"
                    title="This skill is listed in your competencies but not demonstrated in projects or experience"
                  >
                    Not Demonstrated with Evidence
                  </span>
                )}
              </div>

              {/* Title & Description */}
              <h3 className="text-sm font-bold text-slate-900 mb-1">{tip.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed mb-3">{tip.description}</p>

              {/* Observed Weakness Box */}
              <div className="p-3 bg-slate-50 border border-slate-100 rounded-lg text-xs space-y-2 mb-3">
                <div>
                  <span className="font-semibold text-slate-700 block text-[11px] uppercase tracking-wider mb-0.5">
                    Observed Weakness / Evidence Gap:
                  </span>
                  <p className="text-slate-600 text-xs">{tip.observedWeakness}</p>
                </div>

                <div>
                  <span className="font-semibold text-slate-700 block text-[11px] uppercase tracking-wider mb-0.5">
                    Why It Matters:
                  </span>
                  <p className="text-slate-600 text-xs">{tip.whyItMatters}</p>
                </div>
              </div>

              {/* Actionable Next Step */}
              <div className="p-3 bg-emerald-50/40 border border-emerald-100 rounded-lg text-xs">
                <span className="font-semibold text-emerald-900 block text-[11px] uppercase tracking-wider mb-1">
                  Specific Actionable Step:
                </span>
                <p className="text-emerald-950 font-medium leading-relaxed">{tip.actionableStep}</p>

                {tip.actionableSteps && tip.actionableSteps.length > 1 && (
                  <ul className="mt-2 space-y-1 list-disc list-inside text-emerald-900 text-[11px]">
                    {tip.actionableSteps.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Supporting Evidence Cite */}
              <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
                <span className="truncate">Evidence Basis: {tip.supportingEvidence}</span>
                <span className="font-mono text-[10px] text-slate-400 shrink-0 ml-2">ID: {tip.id}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Ethical Guardrail Notice */}
      <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-400 text-center">
        Recommendations focus on verifiable competencies and never suggest fabricating metrics or credentials.
      </div>
    </section>
  );
};
