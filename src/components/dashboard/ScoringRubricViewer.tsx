/**
 * @file src/components/dashboard/ScoringRubricViewer.tsx
 * Comprehensive breakdown of the 10-point transparent scoring rubric.
 */

import React from 'react';

export const ScoringRubricViewer: React.FC = () => {
  const rubricDetails = [
    {
      name: '1. Action Verbs & Quantified Metrics',
      maxPoints: 2.5,
      benchmark: 'Strong impact orientation',
      criteria: [
        'Each work experience bullet begins with an active, outcome-driven verb (e.g. Engineered, Spearheaded, Reduced).',
        'Demonstrates quantifiable business results (e.g. "increased throughput by 34%", "cut latency by 120ms").',
        'Avoids passive duty phrases such as "responsible for" or "assisted with".'
      ]
    },
    {
      name: '2. Experience Depth & Progression',
      maxPoints: 2.5,
      benchmark: 'Career trajectory & seniority',
      criteria: [
        'Clear continuity across job roles without unexplained multi-year gaps.',
        'Demonstration of expanding scope of responsibility or technical leadership over time.',
        'Alignment between tenure length and declared skill competencies.'
      ]
    },
    {
      name: '3. Skill Clarity & Categorization',
      maxPoints: 2.0,
      benchmark: 'Competency precision',
      criteria: [
        'Skills are explicitly categorized into Technical, Soft, Domain, Tooling, and Languages.',
        'Avoids buzzword stuffing and presents contemporary, in-demand technical competencies.',
        'Provides demonstrable evidence or years of experience for core proficiencies.'
      ]
    },
    {
      name: '4. Education & Accredited Credentials',
      maxPoints: 1.5,
      benchmark: 'Academic & certification validation',
      criteria: [
        'Clear degree or coursework declaration with institution and completion timeframe.',
        'Recognized industry certifications (e.g. AWS, GCP, PMP) with verified relevance.',
        'Academic honors or notable extracurricular achievements where applicable.'
      ]
    },
    {
      name: '5. Presentation, Layout & Hygiene',
      maxPoints: 1.5,
      benchmark: 'Structural readability',
      criteria: [
        'Strict visual consistency: dates, bullet indentation, and typography.',
        'Absence of typos, grammatical errors, and broken punctuation.',
        'High information density without visual crowding (scannable within 6 seconds).'
      ]
    }
  ];

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-xl font-bold text-slate-900">10-Point Profile Scoring Rubric</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Objective mathematical weighting scheduled for Phase 4 implementation.
          </p>
        </div>
        <div className="text-xs font-mono font-semibold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-lg">
          Total Maximum Score: 10.0 Pts
        </div>
      </div>

      <div className="mt-6 space-y-6">
        {rubricDetails.map((item) => (
          <div key={item.name} className="border border-slate-200 rounded-lg p-4 bg-slate-50/40">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{item.name}</h3>
                <span className="text-xs text-slate-500">{item.benchmark}</span>
              </div>
              <span className="text-xs font-mono font-semibold text-slate-800 bg-white border border-slate-200 px-2 py-0.5 rounded self-start sm:self-auto">
                Max {item.maxPoints.toFixed(1)} Pts
              </span>
            </div>

            <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
              {item.criteria.map((c, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-slate-400 mt-0.5" aria-hidden="true">•</span>
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
};
