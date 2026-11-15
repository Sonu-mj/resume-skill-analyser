/**
 * @file src/components/dashboard/ProfileRatingCard.tsx
 * Displays the transparent 10-point Profile Strength Score with full breakdown across the 5 rubric criteria:
 * 1. Relevant Skills (0–3)
 * 2. Projects and Practical Application (0–2)
 * 3. Relevant Experience or Practical Work (0–2)
 * 4. Achievements and Evidence of Results (0–1)
 * 5. Resume Completeness, Clarity and Organization (0–2)
 * Handles evaluated and insufficient_evidence states with explainable rationales.
 */

import React, { useState } from 'react';
import { ProfileRating, CriterionEvaluation } from '../../../shared/types.ts';

interface ProfileRatingCardProps {
  rating: ProfileRating | null;
  isLoading?: boolean;
}

export const ProfileRatingCard: React.FC<ProfileRatingCardProps> = ({ rating, isLoading }) => {
  const [expandedCriterion, setExpandedCriterion] = useState<string | null>(null);

  if (isLoading) {
    return (
      <section
        aria-labelledby="rating-card-heading"
        className="bg-white border border-slate-200 rounded-xl p-6"
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Profile Strength
            </span>
            <h2 id="rating-card-heading" className="text-lg font-bold text-slate-900">
              10-Point Rubric Rating
            </h2>
          </div>
          <span className="text-xs text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md font-medium">
            Scoring...
          </span>
        </div>

        <div className="mt-6 space-y-4 animate-pulse">
          <div className="h-14 bg-slate-100 rounded w-1/2" />
          <div className="space-y-3 pt-2">
            <div className="h-10 bg-slate-100 rounded" />
            <div className="h-10 bg-slate-100 rounded" />
            <div className="h-10 bg-slate-100 rounded" />
          </div>
        </div>
      </section>
    );
  }

  if (!rating) {
    return (
      <section
        aria-labelledby="rating-card-heading"
        className="bg-white border border-slate-200 rounded-xl p-6"
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Profile Strength
            </span>
            <h2 id="rating-card-heading" className="text-lg font-bold text-slate-900">
              10-Point Rubric Rating
            </h2>
          </div>
          <span className="text-xs text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
            10.0 Scale
          </span>
        </div>

        <div className="mt-6 border border-dashed border-slate-200 rounded-lg p-6 text-center bg-slate-50/40">
          <div className="text-sm font-semibold text-slate-800">No Profile Rating Calculated</div>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
            Upload and analyze a resume to calculate an explainable, server-side score based on the 5-factor rubric.
          </p>
        </div>
      </section>
    );
  }

  // Handle Insufficient Evidence State explicitly
  if (rating.status === 'insufficient_evidence') {
    return (
      <section
        aria-labelledby="rating-card-heading"
        className="bg-white border border-amber-200 rounded-xl p-6"
      >
        <div className="flex items-center justify-between pb-4 border-b border-amber-100">
          <div>
            <span className="text-xs font-semibold text-amber-700 uppercase tracking-wider">
              Profile Strength Assessment
            </span>
            <h2 id="rating-card-heading" className="text-lg font-bold text-slate-900">
              10-Point Rubric Rating
            </h2>
          </div>
          <span className="text-xs font-medium text-amber-800 bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200">
            Insufficient Evidence
          </span>
        </div>

        <div className="mt-6 p-4 bg-amber-50/70 border border-amber-200 rounded-lg text-amber-900">
          <div className="flex items-start gap-2.5">
            <svg
              className="w-5 h-5 text-amber-600 shrink-0 mt-0.5"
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
              <span className="text-xs font-bold uppercase tracking-wider block">
                Evidence Baseline Not Met (Score: 0.0 / 10.0)
              </span>
              <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                {rating.insufficientEvidenceReason ||
                  'The uploaded resume does not contain enough verifiable structure (requires at least 2 structured resume sections or 3 verified skills) to calculate a trustworthy strength score.'}
              </p>
              <p className="text-xs text-amber-700 mt-2 font-medium">
                To evaluate your profile, please upload a more comprehensive resume containing documented skills, projects, and work or academic history.
              </p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Evaluated State
  const criteriaList: Array<{ key: string; item?: CriterionEvaluation; fallbackMax: number }> = [
    {
      key: 'relevantSkills',
      item: rating.criteria?.relevantSkills,
      fallbackMax: 3.0,
    },
    {
      key: 'projectsAndApplication',
      item: rating.criteria?.projectsAndApplication,
      fallbackMax: 2.0,
    },
    {
      key: 'experienceOrPracticalWork',
      item: rating.criteria?.experienceOrPracticalWork,
      fallbackMax: 2.0,
    },
    {
      key: 'achievementsAndResults',
      item: rating.criteria?.achievementsAndResults,
      fallbackMax: 1.0,
    },
    {
      key: 'resumeCompletenessAndClarity',
      item: rating.criteria?.resumeCompletenessAndClarity,
      fallbackMax: 2.0,
    },
  ];

  return (
    <section
      aria-labelledby="rating-card-heading"
      className="bg-white border border-slate-200 rounded-xl p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">
            Deterministic Evaluation · {rating.rubricVersion}
          </span>
          <h2 id="rating-card-heading" className="text-lg font-bold text-slate-900 mt-0.5">
            Profile Strength Rating
          </h2>
        </div>

        <span className="text-xs font-medium text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-100 self-start sm:self-auto">
          Evaluated Successfully
        </span>
      </div>

      {/* Main Score Hero */}
      <div className="mt-5 p-4 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between">
        <div>
          <span className="text-xs text-slate-500 block">Overall Profile Strength</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="text-3xl font-extrabold text-slate-900 font-mono tabular-nums">
              {rating.overallScore.toFixed(1)}
            </span>
            <span className="text-sm font-semibold text-slate-400 font-mono">/ 10.0</span>
          </div>
          {rating.targetRole && (
            <span className="text-[11px] text-slate-500 mt-1 block">
              Benchmarked for: <strong className="text-slate-700">{rating.targetRole}</strong>
            </span>
          )}
        </div>

        <div className="text-right">
          <div className="text-xs font-medium text-slate-600">
            {rating.overallScore >= 8.0
              ? 'Excellent Foundation'
              : rating.overallScore >= 6.0
              ? 'Competitive Foundation'
              : 'Developing Profile'}
          </div>
          <span className="text-[11px] text-slate-400 block mt-0.5">Zero demographic bias</span>
        </div>
      </div>

      {/* 5-Factor Rubric Breakdown */}
      <div className="mt-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
            Rubric Factor Breakdown (10.0 Max)
          </h3>
          <span className="text-[11px] text-slate-400">Click factor to view rationale</span>
        </div>

        <div className="space-y-2.5">
          {criteriaList.map(({ key, item, fallbackMax }) => {
            if (!item) return null;
            const isExpanded = expandedCriterion === key;
            const pct = Math.min(100, Math.max(0, (item.score / item.maxScore) * 100));

            return (
              <div
                key={key}
                onClick={() => setExpandedCriterion(isExpanded ? null : key)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setExpandedCriterion(isExpanded ? null : key);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-expanded={isExpanded}
                className={`p-3 rounded-lg border text-left cursor-pointer transition-all ${
                  isExpanded
                    ? 'border-slate-300 bg-slate-50 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-semibold text-slate-900">{item.name}</span>
                  <span className="text-xs font-mono tabular-nums font-bold text-slate-800 shrink-0">
                    {item.score.toFixed(1)} <span className="text-slate-400 font-normal">/ {item.maxScore.toFixed(1)}</span>
                  </span>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-slate-900 h-1.5 rounded-full transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                {/* Expandable rationale & supporting evidence */}
                {isExpanded && (
                  <div className="mt-3 pt-2.5 border-t border-slate-200 text-xs space-y-2 text-slate-600">
                    <p className="leading-relaxed font-medium text-slate-700">{item.rationale}</p>
                    {item.supportingEvidence && item.supportingEvidence.length > 0 && (
                      <div>
                        <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
                          Supporting Evidence:
                        </span>
                        <ul className="space-y-1 text-[11px] text-slate-600">
                          {item.supportingEvidence.map((ev, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="text-emerald-600 mt-0.5">✓</span>
                              <span>{ev}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Summary Insights */}
      {rating.strengths && rating.strengths.length > 0 && (
        <div className="mt-6 pt-4 border-t border-slate-100">
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block mb-2">
            Identified Strengths
          </span>
          <ul className="space-y-1 text-xs text-slate-600">
            {rating.strengths.map((str, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <span className="text-emerald-600 shrink-0 font-bold">·</span>
                <span>{str}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};
