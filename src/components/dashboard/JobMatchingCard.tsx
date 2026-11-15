/**
 * @file src/components/dashboard/JobMatchingCard.tsx
 * Displays ranked job matches with separate match percentages (0–100%),
 * matched vs missing skills, match explanations, sample data badges,
 * and interactive selection for role-tailored recommendations.
 */

import React, { useState } from 'react';
import { JobMatchResult } from '../../../shared/types.ts';

interface JobMatchingCardProps {
  matches: JobMatchResult[];
  selectedJobId: string | null;
  onSelectJob: (jobId: string) => void;
  isLoading?: boolean;
}

export const JobMatchingCard: React.FC<JobMatchingCardProps> = ({
  matches,
  selectedJobId,
  onSelectJob,
  isLoading,
}) => {
  const [filterLevel, setFilterLevel] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null);

  if (isLoading) {
    return (
      <section
        aria-labelledby="job-matching-heading"
        className="bg-white border border-slate-200 rounded-xl p-6"
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Opportunity Engine
            </span>
            <h2 id="job-matching-heading" className="text-lg font-bold text-slate-900">
              Matched Technical Positions
            </h2>
          </div>
          <span className="text-xs text-blue-600 bg-blue-50 px-2.5 py-1 rounded-md font-medium">
            Matching against 52 jobs...
          </span>
        </div>

        <div className="mt-6 space-y-3 animate-pulse">
          <div className="h-16 bg-slate-100 rounded" />
          <div className="h-16 bg-slate-100 rounded" />
          <div className="h-16 bg-slate-100 rounded" />
        </div>
      </section>
    );
  }

  if (!matches || matches.length === 0) {
    return (
      <section
        aria-labelledby="job-matching-heading"
        className="bg-white border border-slate-200 rounded-xl p-6"
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Opportunity Engine
            </span>
            <h2 id="job-matching-heading" className="text-lg font-bold text-slate-900">
              Matched Technical Positions
            </h2>
          </div>
          <span className="text-xs text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
            52 Benchmark Roles
          </span>
        </div>

        <div className="mt-6 border border-dashed border-slate-200 rounded-lg p-6 text-center bg-slate-50/40">
          <div className="text-sm font-semibold text-slate-800">No Job Matches Calculated Yet</div>
          <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
            Upload and analyze a resume to match candidate skills deterministically against our benchmark dataset of 52 verified technical positions.
          </p>
        </div>
      </section>
    );
  }

  // Filter jobs
  const filteredMatches = matches.filter((m) => {
    const job = m.job;
    const matchesLevel = filterLevel === 'all' || job.experienceLevel === filterLevel;
    const q = searchQuery.toLowerCase().trim();
    const matchesQuery =
      !q ||
      job.title.toLowerCase().includes(q) ||
      job.company.toLowerCase().includes(q) ||
      job.requiredSkills.some((s) => s.toLowerCase().includes(q));
    return matchesLevel && matchesQuery;
  });

  return (
    <section
      aria-labelledby="job-matching-heading"
      className="bg-white border border-slate-200 rounded-xl p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <span className="text-xs font-semibold text-blue-700 uppercase tracking-wider">
            Deterministic Engine · Ranked Results ({matches.length})
          </span>
          <h2 id="job-matching-heading" className="text-lg font-bold text-slate-900 mt-0.5">
            Matched Technical Positions
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md">
            0–100% Match Ratio
          </span>
        </div>
      </div>

      <p className="text-xs text-slate-500 mt-3 leading-relaxed">
        Select any role to view detailed skill overlaps, missing qualifications, and generate role-tailored improvement recommendations.
      </p>

      {/* Filter and Search Bar */}
      <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1 overflow-x-auto pb-1 max-w-full">
          {['all', 'entry', 'mid', 'senior', 'lead'].map((level) => (
            <button
              key={level}
              onClick={() => setFilterLevel(level)}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md capitalize whitespace-nowrap transition-colors ${
                filterLevel === level
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:text-slate-900'
              }`}
            >
              {level === 'all' ? 'All Levels' : level}
            </button>
          ))}
        </div>

        <input
          type="search"
          placeholder="Filter by title or skill..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="text-xs px-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-900 w-full sm:w-48"
          aria-label="Filter jobs by title or skill"
        />
      </div>

      {/* Ranked Job Cards List */}
      <div className="mt-4 space-y-3 max-h-96 overflow-y-auto pr-1">
        {filteredMatches.length === 0 ? (
          <div className="p-4 text-center text-xs text-slate-500 border border-slate-100 rounded-lg bg-slate-50">
            No positions match the current filter criteria.
          </div>
        ) : (
          filteredMatches.map((m) => {
            const isSelected = selectedJobId === m.jobId;
            const isExpanded = expandedJobId === m.jobId;
            const job = m.job;

            return (
              <div
                key={m.jobId}
                className={`p-4 rounded-xl border text-left transition-all ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/30 ring-2 ring-blue-500/20'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <h3 className="text-sm font-bold text-slate-900 truncate">
                        {job.title}
                      </h3>
                      {job.isSample && (
                        <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                          Sample Benchmark Listing
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
                      <span className="font-medium text-slate-700">{job.company}</span>
                      <span aria-hidden="true">·</span>
                      <span>{job.location}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{job.experienceLevel} Level</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{job.employmentType}</span>
                    </div>

                    {/* Concise Match Summary */}
                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {m.analysisSummary}
                    </p>
                  </div>

                  {/* Separate Match Percentage Display */}
                  <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-1 shrink-0 self-stretch sm:self-auto border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100">
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block uppercase tracking-wider">
                        Job Match
                      </span>
                      <span className="text-xl font-bold font-mono tabular-nums text-slate-900">
                        {m.matchScore}%
                      </span>
                    </div>

                    <button
                      onClick={() => onSelectJob(m.jobId)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap mt-1 ${
                        isSelected
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {isSelected ? 'Selected Target Role ✓' : 'Select for Tips'}
                    </button>
                  </div>
                </div>

                {/* Skills Overlap Strip */}
                <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="font-semibold text-slate-600">Matched:</span>
                    {m.matchedSkills.length > 0 ? (
                      m.matchedSkills.slice(0, 4).map((s) => (
                        <span
                          key={s}
                          className="font-medium text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100"
                        >
                          ✓ {s}
                        </span>
                      ))
                    ) : (
                      <span className="text-slate-400 italic">None</span>
                    )}
                    {m.matchedSkills.length > 4 && (
                      <span className="text-slate-500 font-mono">+{m.matchedSkills.length - 4} more</span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="font-semibold text-slate-600">Missing/Unverified:</span>
                    {m.missingSkills.length > 0 ? (
                      m.missingSkills.slice(0, 3).map((s) => (
                        <span
                          key={s}
                          className="font-medium text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-100"
                        >
                          ! {s}
                        </span>
                      ))
                    ) : (
                      <span className="text-emerald-700 font-medium">None (Full Coverage)</span>
                    )}
                    {m.missingSkills.length > 3 && (
                      <span className="text-slate-500 font-mono">+{m.missingSkills.length - 3} more</span>
                    )}
                  </div>

                  <button
                    onClick={() => setExpandedJobId(isExpanded ? null : m.jobId)}
                    className="text-[11px] text-blue-600 hover:text-blue-800 font-medium ml-auto"
                  >
                    {isExpanded ? 'Less details' : 'More details'}
                  </button>
                </div>

                {/* Expanded details */}
                {isExpanded && (
                  <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-2">
                    <p className="leading-relaxed">{job.description}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      <div>
                        <span className="font-semibold text-slate-700 block mb-1">
                          All Required Skills:
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {job.requiredSkills.map((s) => (
                            <span key={s} className="bg-slate-100 px-1.5 py-0.5 rounded text-[11px]">
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                      {job.preferredSkills && job.preferredSkills.length > 0 && (
                        <div>
                          <span className="font-semibold text-slate-700 block mb-1">
                            Preferred Skills:
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {job.preferredSkills.map((s) => (
                              <span key={s} className="bg-slate-50 text-slate-500 px-1.5 py-0.5 rounded text-[11px]">
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
