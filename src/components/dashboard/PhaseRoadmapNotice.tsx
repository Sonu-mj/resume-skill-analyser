/**
 * @file src/components/dashboard/PhaseRoadmapNotice.tsx
 * Interactive Development Phase Roadmap view.
 */

import React from 'react';
import { ProjectPhase } from '../../../shared/types.ts';

interface PhaseRoadmapNoticeProps {
  phases: ProjectPhase[];
}

export const PhaseRoadmapNotice: React.FC<PhaseRoadmapNoticeProps> = ({ phases }) => {
  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-xl font-bold text-slate-900">Project Development Lifecycle</h2>
        <p className="mt-1 text-sm text-slate-600 max-w-3xl">
          Phased development plan for the Resume Skill Extractor & Job Matcher. Phase 1 establishes the full-stack architecture, unified data contracts, server logging, and component layout boundaries.
        </p>

        <div className="mt-6 space-y-4">
          {phases.map((phase) => {
            const isCompleted = phase.status === 'completed';
            const isInProgress = phase.status === 'in_progress';

            return (
              <div
                key={phase.id}
                className={`p-5 rounded-lg border transition-all ${
                  isCompleted
                    ? 'border-emerald-200 bg-emerald-50/40'
                    : isInProgress
                    ? 'border-blue-200 bg-blue-50/40'
                    : 'border-slate-200 bg-slate-50/30'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200/60">
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                        isCompleted
                          ? 'bg-emerald-600 text-white'
                          : isInProgress
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {phase.phaseNumber}
                    </span>
                    <h3 className="text-base font-semibold text-slate-900">{phase.title}</h3>
                  </div>

                  <span
                    className={`text-xs font-medium px-2.5 py-1 rounded-md self-start sm:self-auto ${
                      isCompleted
                        ? 'bg-emerald-100 text-emerald-800'
                        : isInProgress
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {isCompleted ? 'Completed (Current)' : isInProgress ? 'In Progress' : 'Planned'}
                  </span>
                </div>

                <p className="mt-3 text-xs text-slate-600 leading-relaxed">{phase.description}</p>

                <div className="mt-3">
                  <span className="text-[11px] font-semibold text-slate-700 uppercase tracking-wider block mb-1.5">
                    Phase Deliverables:
                  </span>
                  <ul className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-xs text-slate-600">
                    {phase.deliverables.map((d, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-slate-400 mt-0.5" aria-hidden="true">
                          •
                        </span>
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
